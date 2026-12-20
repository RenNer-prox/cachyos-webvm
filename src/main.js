import "./style.css";
import { TinyDOS } from "./dos.js";

const app = document.querySelector("#app");
app.innerHTML = `
<div class="shell">
  <header><a class="brand" href="#"><span class="mark">T</span><span>TinyDOS <small>0.1</small></span></a><div class="header-right"><span class="live"><i></i> LOCAL MACHINE</span><a href="https://github.com/RenNer-Prox/cachyos-webvm" target="_blank" rel="noreferrer">SOURCE ↗</a></div></header>
  <main>
    <section class="intro"><div class="eyebrow">A COMPUTER FROM THE GROUND UP</div><h1>Your own little <span>DOS machine.</span></h1><p>A tiny 16-bit x86 real-mode CPU emulator written in JavaScript. No QEMU, no external emulator library, no server-side virtual machine.</p></section>
    <section class="machine">
      <div class="machine-bar"><div class="lights"><i></i><i></i><i></i></div><span>IBM PC COMPATIBLE · 8086 REAL MODE</span><span class="machine-state" id="state">POWERED OFF</span></div>
      <div class="terminal" id="terminal" role="log" aria-live="polite"><div class="boot-placeholder">TINYDOS<br><span>PRESS POWER TO START</span></div></div>
      <form class="command" id="command-form"><label for="command">A:\&gt;</label><input id="command" autocomplete="off" autocapitalize="off" spellcheck="false" disabled aria-label="DOS command"><button id="send" disabled>ENTER</button></form>
      <div class="machine-foot"><span>CPU <b>8086</b></span><span>RAM <b>640 KB conventional</b></span><span>DISK <b>Browser-local files</b></span><span id="instruction-count">0 instructions</span></div>
    </section>
    <div class="actions"><button class="power" id="power">⏻ &nbsp; POWER ON</button><button id="reset" disabled>REBOOT</button><button id="clear" disabled>CLEAR SCREEN</button></div>
    <section class="info"><div><b>WHAT'S EMULATED</b><p>16-bit registers, 1 MiB address space, segmented memory, instruction fetch/decode/execute, flags, stack, and DOS INT 21h services for the boot program.</p></div><div><b>BUILT-IN DOS COMMANDS</b><p>HELP, VER, CLS, DIR, ECHO, MEM, DATE, TIME, TYPE, WRITE, DEL, REBOOT.</p></div></section>
    <footer>EXPERIMENTAL SOFTWARE · NOT MS-DOS · FILES STAY IN THIS BROWSER</footer>
  </main>
  <div class="toast" id="toast" role="status"></div>
</div>`;
const $ = (s) => document.querySelector(s);
const terminal = $("#terminal");
let dos = null;
let booted = false;
function append(value) {
  terminal.textContent += value;
  terminal.scrollTop = terminal.scrollHeight;
}
function clearScreen() { terminal.textContent = ""; }
function setRunning(value) {
  booted = value;
  $("#state").textContent = value ? "RUNNING" : "POWERED OFF";
  $("#state").classList.toggle("on", value);
  $("#command").disabled = !value;
  $("#send").disabled = !value;
  $("#reset").disabled = !value;
  $("#clear").disabled = !value;
  $("#power").textContent = value ? "⏻  POWER OFF" : "⏻  POWER ON";
}
function boot() {
  clearScreen();
  dos = new TinyDOS({ write: append, clear: clearScreen });
  try {
    dos.boot();
    $("#instruction-count").textContent = dos.cpu.instructions + " instructions executed";
    setRunning(true);
    $("#command").focus();
  } catch (error) {
    append("\r\nBOOT ERROR: " + error.message + "\r\n");
    setRunning(false);
  }
}
$("#power").addEventListener("click", () => {
  if (booted) { setRunning(false); append("\r\nMachine powered off.\r\n"); }
  else boot();
});
$("#reset").addEventListener("click", boot);
$("#clear").addEventListener("click", () => { if (booted) { clearScreen(); append("A:\\>"); } });
$("#command-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (!booted) return;
  const input = $("#command");
  const value = input.value;
  append(value + "\r\n");
  input.value = "";
  try { dos.execute(value); }
  catch (error) { append("DOS ERROR: " + error.message + "\r\nA:\\>"); }
  $("#instruction-count").textContent = dos.cpu.instructions + " instructions executed";
  terminal.scrollTop = terminal.scrollHeight;
});
