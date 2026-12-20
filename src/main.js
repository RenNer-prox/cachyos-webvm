import "./style.css";
import { requestPersistentStorage, getStorageInfo, createPersistentDisk, exportPersistentDisk, importPersistentDisk, loadPreferences, savePreferences } from "./storage.js";

const app = document.querySelector("#app");
app.innerHTML = `
<div class="app-frame">
  <header class="topbar">
    <a class="brand" href="#" aria-label="WebVM home"><span class="brand-symbol">W</span><span class="brand-name">web<span>vm</span></span></a>
    <div class="top-meta"><span class="platform-pill"><i></i> LOCAL x86_64</span><a class="github-link" href="https://github.com/RenNer-Prox/cachyos-webvm" target="_blank" rel="noreferrer">GitHub <span>↗</span></a></div>
  </header>

  <main>
    <section class="intro">
      <div class="overline"><span class="overline-line"></span> A COMPUTER INSIDE YOUR BROWSER</div>
      <div class="intro-row"><div><h1>Your Linux machine.<br><span>Anywhere you open it.</span></h1><p>Boot a real x86_64 Linux system in a browser tab. Your virtual disk stays in this browser's on-device storage.</p></div><div class="arch-stamp"><strong>x86</strong><span>64-bit<br>WASM</span></div></div>
    </section>

    <section class="desktop">
      <div class="desktop-bar"><div class="window-controls"><i></i><i></i><i></i></div><span>WEBVM / MACHINE 01</span><span class="desktop-bar-right">SESSION <b>LOCAL</b></span></div>
      <div class="desktop-body">
        <section class="console-panel">
          <div class="console-top"><div><span class="micro-label">VIRTUAL DISPLAY</span><h2>Machine console</h2></div><span class="status-chip" id="vm-state"><i></i> ENGINE BUILDING</span></div>
          <div class="console-screen" id="console-screen">
            <div class="console-center"><div class="console-glyph">W<span>_</span></div><div class="console-heading" id="screen-title">Ready when the engine is.</div><p id="screen-message">The x86_64 QEMU runtime is being built. Once connected, this panel becomes your Linux terminal.</p><div class="console-lines"><span></span><span></span><span></span></div></div>
            <div class="screen-corner">TTY0 <span>·</span> 80×25</div>
          </div>
          <div class="console-footer"><span><i class="green-dot"></i> Browser-side execution</span><span id="iso-state">No ISO selected</span></div>
        </section>

        <aside class="control-panel">
          <div class="panel-heading"><div><span class="micro-label">SYSTEM SETUP</span><h2>New machine</h2></div><span class="step-number">01</span></div>
          <div class="control-group"><label for="guest">Operating system</label><select id="guest" class="select-control"><option value="arch">Arch Linux</option><option value="cachyos">CachyOS</option><option value="other">Other (custom ISO)</option></select><p class="helper" id="guest-description">A clean Arch Linux environment.</p></div>
          <div class="control-group" id="iso-upload-group" hidden><label>Custom boot media</label><label class="upload-box" for="iso-file"><span class="upload-icon">↑</span><span class="upload-copy"><b id="iso-name">Choose an ISO image</b><small id="iso-detail">The file stays on this device</small></span><span class="upload-action">Browse</span></label><input id="iso-file" type="file" accept=".iso,application/x-iso9660-image" hidden></div>
          <div class="control-grid">
            <div class="control-group"><label for="memory">Memory</label><select id="memory" class="select-control"><option value="2048">2 GB</option><option value="4096" selected>4 GB</option><option value="6144">6 GB</option><option value="8192">8 GB</option></select></div>
            <div class="control-group"><label for="cores">CPU cores</label><select id="cores" class="select-control"><option value="1">1 core</option><option value="2" selected>2 cores</option><option value="4">4 cores</option></select></div>
          </div>
          <button class="boot-button" id="start" disabled><span>Start virtual machine</span><span>↗</span></button>
          <p class="boot-note">Boot is locked until the emulator and terminal are connected and tested.</p>
        </aside>
      </div>
    </section>

    <section class="storage-section">
      <div class="section-heading"><div><span class="micro-label">YOUR DATA STAYS YOURS</span><h2>Virtual disk</h2><p>A private disk image stored by your browser. Nothing is uploaded to this project's server.</p></div><span class="storage-chip" id="storage-state">CHECKING STORAGE</span></div>
      <div class="storage-overview">
        <div class="disk-visual"><div class="disk-icon"><span></span><span></span><span></span></div><div><small>LOCAL DISK IMAGE</small><strong id="disk-size">Not created</strong></div></div>
        <div class="storage-metric"><small>Browser storage used</small><strong id="storage-used">Checking…</strong></div>
        <div class="storage-metric"><small>Persistent storage</small><strong id="persistence">Checking…</strong></div>
      </div>
      <div class="storage-bottom"><div class="storage-actions"><button class="action-button primary" id="create-disk">＋ Create 10 GB disk</button><button class="action-button" id="export-disk" disabled>↓ Export backup</button><label class="action-button import-action" for="disk-import">↑ Import raw disk</label><input id="disk-import" type="file" accept=".img,.raw" hidden></div><span class="storage-footnote" id="storage-note">Checking browser storage support…</span></div>
    </section>

    <section class="build-card"><div class="build-icon">⌘</div><div><strong>Engine status</strong><p id="engine-status">The QEMU WebAssembly build is being repaired. The interface and local disk manager are available; guest boot is not enabled yet.</p></div><a href="https://github.com/RenNer-Prox/cachyos-webvm/actions" target="_blank" rel="noreferrer">Build logs ↗</a></section>
  </main>
  <footer><span>WEBVM <b>·</b> EXPERIMENTAL</span><span>Independent project · not affiliated with Arch Linux or CachyOS</span></footer>
  <div class="toast" id="toast" role="status" aria-live="polite"></div>
</div>`;

const $ = (selector) => document.querySelector(selector);
const formatBytes = (bytes) => {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** index).toFixed(index > 1 ? 2 : 0)} ${units[index]}`;
};
let toastTimer;
function notify(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 3200);
}
function persistPreferences() {
  return savePreferences({ guest: $("#guest").value, memory: $("#memory").value, cores: $("#cores").value }).catch((error) => notify(error.message));
}
async function refreshStorage() {
  try {
    const info = await getStorageInfo();
    $("#storage-state").textContent = info.opfs ? "LOCAL STORAGE READY" : "STORAGE UNAVAILABLE";
    $("#disk-size").textContent = info.diskBytes ? formatBytes(info.diskBytes) : "Not created";
    $("#storage-used").textContent = `${formatBytes(info.usage)} / ${formatBytes(info.quota)}`;
    $("#persistence").textContent = info.persisted ? "Protected" : "Not granted";
    $("#export-disk").disabled = !info.diskBytes;
    $("#create-disk").disabled = !info.opfs;
    $("#storage-note").textContent = info.opfs
      ? "Stored in this browser's Origin Private File System. Export a backup before clearing browser data."
      : "This browser does not support OPFS. Local virtual-disk storage is unavailable.";
  } catch (error) {
    $("#storage-state").textContent = "STORAGE ERROR";
    $("#storage-note").textContent = error.message;
  }
}
function updateGuestDescription() {
  const guest = $("#guest").value;
  $("#iso-upload-group").hidden = guest !== "other";
  const descriptions = {
    arch: ["A clean, minimal Arch Linux environment.", "Arch Linux selected."],
    cachyos: ["Performance-focused Arch-based Linux.", "CachyOS selected."],
    other: ["Use a compatible x86_64 Linux ISO of your choice.", "Custom Linux ISO selected."]
  };
  const [description, title] = descriptions[guest] ?? descriptions.arch;
  $("#guest-description").textContent = description;
  $("#screen-title").textContent = title;
  $("#iso-state").textContent = guest === "other" ? "No ISO selected" : "Built-in ISO not connected";
  $("#iso-name").textContent = "Choose your Linux ISO";
  $("#iso-detail").textContent = guest === "other" ? "Compatible x86_64 ISO · stays on this device" : "The file stays on this device";
  $("#screen-message").textContent = guest === "other"
    ? "Select a compatible x86_64 Linux ISO. Boot support depends on the image and virtual hardware."
    : "The emulator is not yet connected, so it cannot boot this image.";
}
$("#guest").addEventListener("change", () => { updateGuestDescription(); persistPreferences(); });
["#memory", "#cores"].forEach((selector) => $(selector).addEventListener("change", persistPreferences));
$("#iso-file").addEventListener("change", () => {
  if ($("#guest").value !== "other") return;
  const file = $("#iso-file").files?.[0];
  $("#iso-state").textContent = file ? `${file.name} · ${formatBytes(file.size)}` : "No ISO selected";
  $("#iso-name").textContent = file?.name ?? "Choose an ISO image";
  $("#iso-detail").textContent = file ? `${formatBytes(file.size)} · local file` : ($("#guest").value === "other" ? "Compatible x86_64 ISO · stays on this device" : "The file stays on this device");
  if (file) $("#screen-message").textContent = $("#guest").value === "other" ? "Custom ISO selected locally. Boot support depends on the image; the emulator is not yet connected." : "ISO selected locally. The emulator is not yet connected, so it cannot boot this image.";
});
$("#create-disk").addEventListener("click", async () => {
  const button = $("#create-disk");
  button.disabled = true; button.textContent = "Creating disk…";
  try {
    await requestPersistentStorage();
    await createPersistentDisk();
    await refreshStorage();
    notify("10 GB disk image created on this device.");
  } catch (error) { notify(error.message); }
  finally { button.disabled = false; button.textContent = "＋ Create 10 GB disk"; }
});
$("#export-disk").addEventListener("click", async () => {
  try { await exportPersistentDisk(); notify("Disk backup export started."); }
  catch (error) { notify(error.message); }
});
$("#disk-import").addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    await importPersistentDisk(file);
    await refreshStorage();
    notify("Raw disk image imported.");
  } catch (error) { notify(error.message); }
  finally { event.target.value = ""; }
});
$("#start").addEventListener("click", () => notify("The emulator is not ready to boot yet."));
try {
  const prefs = await loadPreferences();
  if (prefs) {
    $("#guest").value = prefs.guest ?? "arch";
    $("#memory").value = prefs.memory ?? "4096";
    $("#cores").value = prefs.cores ?? "2";
  }
  updateGuestDescription();
  await requestPersistentStorage();
  await refreshStorage();
} catch (error) { $("#storage-note").textContent = error.message; }
