import "./style.css";
import { requestPersistentStorage, getStorageInfo, createPersistentDisk, exportPersistentDisk, importPersistentDisk, loadPreferences, savePreferences } from "./storage.js";

const app = document.querySelector("#app");
app.innerHTML = `
<main class="shell">
  <header class="topbar"><a class="brand" href="#"><span class="brand-mark">A</span><span>Arch <b>WebVM</b></span></a><span class="version">x86_64 · WEBASSEMBLY</span></header>
  <section class="hero"><div class="eyebrow"><span class="pulse"></span> YOUR BROWSER. YOUR VIRTUAL PC.</div><h1>Boot Linux.<br><span>Keep your data.</span></h1><p class="intro">A real x86_64 virtual machine running locally in your browser. First target: a basic Arch Linux boot. CachyOS comes next.</p></section>
  <section class="workspace">
    <div class="machine"><div class="machine-head"><div><div class="section-kicker">VIRTUAL DISPLAY</div><h2>Machine console</h2></div><span class="state" id="vm-state">ENGINE BUILD PENDING</span></div>
      <div class="screen"><div class="screen-content"><div class="screen-logo">A<span>W</span></div><p class="screen-title" id="screen-title">Arch Linux is the first boot target.</p><p class="screen-subtitle" id="screen-message">QEMU's x86_64 WebAssembly runtime and serial-console bridge are being integrated. This is not a running VM yet.</p></div></div>
      <div class="machine-foot"><span><i class="led"></i> Local browser execution</span><span id="iso-state">No boot image selected</span></div>
    </div>
    <aside class="settings"><div class="section-kicker">BOOT CONFIGURATION</div><h2>First boot</h2>
      <div class="field"><label for="guest">Linux image</label><select id="guest"><option value="arch">Arch Linux (first)</option><option value="cachyos">CachyOS (later)</option></select></div>
      <label class="file-picker" for="iso-file"><span class="file-icon">＋</span><span><b>Select boot ISO</b><small>Local file; never uploaded</small></span><span class="browse">Browse</span></label><input id="iso-file" type="file" accept=".iso,application/x-iso9660-image" hidden />
      <div class="field"><label for="memory">Memory</label><select id="memory"><option value="2048">2 GB</option><option value="4096" selected>4 GB</option><option value="6144">6 GB</option><option value="8192">8 GB</option></select></div>
      <div class="field"><label for="cores">Virtual CPU cores</label><select id="cores"><option value="1">1 core</option><option value="2" selected>2 cores</option><option value="4">4 cores</option></select></div>
      <button class="start-button" id="start" disabled>Engine integration in progress</button><p class="fineprint">The Start button stays disabled until a real guest can boot and display output.</p>
    </aside>
  </section>
  <section class="storage-panel"><div class="storage-heading"><div><div class="section-kicker">ON-DEVICE STORAGE</div><h2>Virtual disk</h2></div><span class="state" id="storage-state">CHECKING</span></div>
    <p class="storage-copy">The virtual disk lives in this browser's private device storage, not on a project server. Persistent-storage permission reduces automatic cleanup risk, but export backups regularly.</p>
    <div class="storage-stats"><div><small>Disk image</small><b id="disk-size">Not created</b></div><div><small>Browser storage</small><b id="storage-used">Checking…</b></div><div><small>Persistence</small><b id="persistence">Checking…</b></div></div>
    <div class="storage-actions"><button class="secondary" id="create-disk">Create 2 GB disk</button><button class="secondary" id="export-disk" disabled>Export backup</button><label class="secondary import-button" for="disk-import">Import raw disk</label><input id="disk-import" type="file" accept=".img,.raw" hidden /></div>
    <p class="fineprint" id="storage-note">OPFS stores large local files; IndexedDB stores settings. Browser quotas vary.</p>
  </section>
  <section class="status-panel"><div><span class="status-dot"></span><b>Build status</b></div><p id="engine-status">Browser shell ready. Emulator console and persistent block-device integration are still in progress.</p><a href="https://github.com/RenNer-prox/cachyos-webvm" target="_blank" rel="noreferrer">Source ↗</a></section>
  <footer><span>LOCAL VM · NO REMOTE DESKTOP</span><span>Independent project · not affiliated with Arch Linux or CachyOS</span></footer>
</main>`;

const $ = (selector) => document.querySelector(selector);
const formatBytes = (bytes) => {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** index).toFixed(index > 1 ? 2 : 0)} ${units[index]}`;
};

async function refreshStorage() {
  try {
    const info = await getStorageInfo();
    $("#storage-state").textContent = info.opfs ? "OPFS READY" : "OPFS UNAVAILABLE";
    $("#disk-size").textContent = info.diskBytes ? formatBytes(info.diskBytes) : "Not created";
    $("#storage-used").textContent = `${formatBytes(info.usage)} / ${formatBytes(info.quota)}`;
    $("#persistence").textContent = info.persisted ? "Granted" : "Not granted";
    $("#export-disk").disabled = !info.diskBytes;
    $("#create-disk").disabled = !info.opfs;
    $("#storage-note").textContent = info.opfs
      ? "Disk file is stored on this device. It is not attached to QEMU yet; that adapter must be tested before guest writes are enabled."
      : "This browser does not expose OPFS. Local virtual-disk storage is unavailable.";
  } catch (error) {
    $("#storage-state").textContent = "STORAGE ERROR";
    $("#storage-note").textContent = error.message;
  }
}

$("#iso-file").addEventListener("change", () => {
  const file = $("#iso-file").files?.[0];
  $("#iso-state").textContent = file ? `${file.name} · ${formatBytes(file.size)}` : "No boot image selected";
  $("#screen-message").textContent = file
    ? "ISO selected locally. The emulator is not connected yet, so it cannot boot it."
    : "Select an Arch Linux ISO to prepare the first boot.";
  if (file) savePreferences({ guest: $("#guest").value, memory: $("#memory").value, cores: $("#cores").value }).catch(console.error);
});
$("#guest").addEventListener("change", () => {
  $("#screen-title").textContent = $("#guest").value === "arch" ? "Arch Linux is the first boot target." : "CachyOS is the next milestone.";
});
$("#create-disk").addEventListener("click", async () => {
  const button = $("#create-disk");
  button.disabled = true; button.textContent = "Creating…";
  try {
    await requestPersistentStorage();
    await createPersistentDisk();
    await refreshStorage();
    $("#storage-note").textContent = "2 GB raw disk image created locally. It is not attached to QEMU until the block-device adapter is complete.";
  } catch (error) { $("#storage-note").textContent = error.message; }
  finally { button.disabled = false; button.textContent = "Create 2 GB disk"; }
});
$("#export-disk").addEventListener("click", async () => {
  try { await exportPersistentDisk(); }
  catch (error) { $("#storage-note").textContent = error.message; }
});
$("#disk-import").addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    await importPersistentDisk(file);
    await refreshStorage();
    $("#storage-note").textContent = "Raw disk image imported locally. QEMU attachment is still being implemented.";
  } catch (error) { $("#storage-note").textContent = error.message; }
  finally { event.target.value = ""; }
});
$("#start").addEventListener("click", () => {
  $("#screen-message").textContent = "The emulator is not ready to boot. Start will be enabled after the x86_64 runtime and console are verified.";
});

try {
  const prefs = await loadPreferences();
  if (prefs) { $("#guest").value = prefs.guest ?? "arch"; $("#memory").value = prefs.memory ?? "4096"; $("#cores").value = prefs.cores ?? "2"; }
  await requestPersistentStorage();
  await refreshStorage();
} catch (error) { $("#storage-note").textContent = error.message; }
