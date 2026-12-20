import "./style.css";

const app = document.querySelector("#app");

app.innerHTML = `
  <main class="shell">
    <header class="topbar">
      <a class="brand" href="#" aria-label="CachyOS WebVM home">
        <span class="brand-mark">C</span>
        <span>CachyOS <b>WebVM</b></span>
      </a>
      <span class="version">EXPERIMENTAL · x86_64</span>
    </header>

    <section class="hero">
      <div class="eyebrow"><span class="pulse"></span> LOCAL VIRTUAL MACHINE</div>
      <h1>A real Linux PC.<br><span>Inside your browser.</span></h1>
      <p class="intro">Boot CachyOS in an x86_64 machine emulated with WebAssembly. Your ISO and virtual disk stay in this browser.</p>
    </section>

    <section class="workspace" aria-label="Virtual machine setup">
      <div class="machine">
        <div class="machine-head">
          <div>
            <div class="section-kicker">VIRTUAL DISPLAY</div>
            <h2>Machine console</h2>
          </div>
          <span class="state" id="vm-state">ENGINE MISSING</span>
        </div>
        <div class="screen" id="screen">
          <div class="screen-content">
            <div class="screen-logo">C<span>W</span></div>
            <p class="screen-title">Your virtual machine will appear here.</p>
            <p class="screen-subtitle" id="screen-message">The QEMU WebAssembly engine and display bridge have not been built yet.</p>
          </div>
        </div>
        <div class="machine-foot">
          <span><i class="led"></i> Browser-local execution</span>
          <span id="iso-state">No ISO selected</span>
        </div>
      </div>

      <aside class="settings">
        <div class="section-kicker">MACHINE CONFIGURATION</div>
        <h2>Boot settings</h2>

        <label class="file-picker" for="iso-file">
          <span class="file-icon">＋</span>
          <span><b>Select CachyOS ISO</b><small>Official x86_64 live image</small></span>
          <span class="browse">Browse</span>
        </label>
        <input id="iso-file" type="file" accept=".iso,application/x-iso9660-image" hidden />

        <div class="field">
          <label for="memory">Memory</label>
          <select id="memory">
            <option value="2048">2 GB</option>
            <option value="4096" selected>4 GB</option>
            <option value="6144">6 GB</option>
            <option value="8192">8 GB</option>
          </select>
        </div>
        <div class="field">
          <label for="cores">Virtual CPU cores</label>
          <select id="cores">
            <option value="1">1 core</option>
            <option value="2" selected>2 cores</option>
            <option value="4">4 cores</option>
          </select>
        </div>

        <button class="start-button" id="start" disabled>Emulator engine not ready</button>
        <p class="fineprint">Starting a full desktop needs substantial memory and CPU. Mobile browsers may not have enough resources.</p>
      </aside>
    </section>

    <section class="status-panel">
      <div><span class="status-dot"></span><b>Development status</b></div>
      <p id="engine-status">Browser shell loaded. QEMU WASM engine, VGA output, and input integration are still being built.</p>
      <a href="https://github.com/RenNer-prox/cachyos-webvm" target="_blank" rel="noreferrer">View source on GitHub ↗</a>
    </section>

    <footer><span>NOT A REMOTE DESKTOP</span><span>© CachyOS WebVM · Independent project</span></footer>
  </main>
`;

const isoInput = document.querySelector("#iso-file");
const isoState = document.querySelector("#iso-state");
const screenMessage = document.querySelector("#screen-message");
const startButton = document.querySelector("#start");

let selectedIso = null;

isoInput.addEventListener("change", () => {
  selectedIso = isoInput.files?.[0] ?? null;
  if (!selectedIso) {
    isoState.textContent = "No ISO selected";
    return;
  }

  const sizeGiB = selectedIso.size / (1024 ** 3);
  isoState.textContent = `${selectedIso.name} · ${sizeGiB.toFixed(2)} GiB`;
  screenMessage.textContent = "ISO selected locally. The VM engine is not ready to boot it yet.";
});

// Never present a non-functional control as if it starts a VM.
startButton.disabled = true;
