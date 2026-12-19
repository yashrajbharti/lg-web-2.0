import { CameraQrScanner, parseConnectPayload } from '../qrScanner.js';

function esc(s) {
  return String(s || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export class LgSettings extends HTMLElement {
  init({ rig, toast }) {
    this.rig = rig;
    this.toast = toast;
    this._scanner = null;
    this.render();

    rig.on('status', () => this.syncStatus());
    rig.on('peers', () => this.syncStatus());
  }

  disconnectedCallback() {
    this._stopScan();
  }

  render() {
    this.innerHTML = `
      <div class="settings-container">
        <!-- Exact Top Status Row -->
        <div class="status-row">
          <span class="status-label">Status:</span>
          <div class="md-assist-chip disconnected" id="set-status-chip">
            <span class="material-symbols-outlined chip-icon" id="set-status-icon">close</span>
            <span id="set-status-text">Not Connected</span>
          </div>
        </div>

        <!-- Exact Full-Width Tonal "Scan QR to Connect" Pill -->
        <button type="button" class="md-tonal-wide" id="scan-qr">
          <span class="material-symbols-outlined">qr_code_scanner</span>
          <span>Scan QR to Connect</span>
        </button>

        <!-- Exact "OR" Horizontal Divider -->
        <div class="or-divider"><span>OR</span></div>

        <!-- Clean Material 3 Outlined Text Fields (Zero SSH fields needed!) -->
        <form class="settings-form" id="settings-form">
          <div class="md-outlined-field">
            <input
              type="text"
              id="field-rig-url"
              value="${esc(this.rig.rigUrl)}"
              placeholder="https://xxxx.ngrok-free.app"
              autocomplete="off"
              spellcheck="false"
              required
            />
            <label for="field-rig-url">Rig Server URL*</label>
          </div>

          <div class="md-outlined-field">
            <input
              type="text"
              id="field-channel"
              value="${esc(this.rig.channel)}"
              placeholder="panoglobe-sync-v1"
              autocomplete="off"
              spellcheck="false"
            />
            <label for="field-channel">Sync Channel</label>
          </div>

          <div class="settings-quick-row">
            <button type="button" class="home-mini-chip" data-preset="http://127.0.0.1:5173">Local Dev :5173</button>
            <button type="button" class="home-mini-chip" data-preset="http://localhost:3000">Server :3000</button>
          </div>

          <!-- Exact Full-Width Primary Filled Pill Submit Button -->
          <button type="submit" class="md-filled-primary" id="btn-connect-lg">
            Connect to LG
          </button>
        </form>

        <!-- Live Connection Info Chips -->
        <div class="settings-chips" id="settings-diag"></div>
      </div>

      <!-- Exact Original lg-web Fullscreen Camera QR Scanner Overlay -->
      <div class="qr-fullscreen" id="qr-overlay">
        <video id="qr-cam-video" playsinline muted></video>
        <button type="button" class="qr-back-btn" id="btn-qr-close" aria-label="Back to Settings">
          <span class="material-symbols-outlined">arrow_back</span>
        </button>
        <svg
          class="scan-region-highlight-svg"
          width="200"
          height="200"
          viewBox="0 0 238 238"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <g clip-path="url(#qr-clip-0)">
            <path d="M236 207V228C236 230.122 235.157 232.157 233.657 233.657C232.157 235.157 230.122 236 228 236H207" stroke="url(#qr-grad-br)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M31 236H10C7.87827 236 5.84344 235.157 4.34315 233.657C2.84285 232.157 2 230.122 2 228V207" stroke="url(#qr-grad-bl)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M207 2H228C230.122 2 232.157 2.84285 233.657 4.34315C235.157 5.84344 236 7.87827 236 10V31" stroke="url(#qr-grad-tr)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M32 2H11C8.87827 2 6.84344 2.84285 5.34315 4.34315C3.84285 5.84344 3 7.87827 3 10V31" stroke="url(#qr-grad-tl)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
            <line class="qr-scan-line" x1="4" y1="118" x2="233" y2="118" stroke="#F5F5F5" stroke-width="2" stroke-linecap="round"/>
          </g>
          <defs>
            <clipPath id="qr-clip-0"><rect width="238" height="238" fill="white"/></clipPath>
            <linearGradient id="qr-grad-tl" x1="3" y1="31" x2="32" y2="2" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#F59B14" />
              <stop offset="46%" stop-color="#EA4335" />
              <stop offset="56%" stop-color="#EA4335" />
              <stop offset="100%" stop-color="#7A6CF2" />
            </linearGradient>
            <linearGradient id="qr-grad-tr" x1="207" y1="2" x2="236" y2="31" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#9A64EC" />
              <stop offset="46%" stop-color="#4285F4" />
              <stop offset="56%" stop-color="#4285F4" />
              <stop offset="100%" stop-color="#2EB086" />
            </linearGradient>
            <linearGradient id="qr-grad-br" x1="236" y1="207" x2="207" y2="236" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#3699DA" />
              <stop offset="46%" stop-color="#34A853" />
              <stop offset="56%" stop-color="#34A853" />
              <stop offset="100%" stop-color="#B8C31A" />
            </linearGradient>
            <linearGradient id="qr-grad-bl" x1="31" y1="236" x2="2" y2="207" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#7EB836" />
              <stop offset="46%" stop-color="#FBBC05" />
              <stop offset="56%" stop-color="#FBBC05" />
              <stop offset="100%" stop-color="#F06A24" />
            </linearGradient>
          </defs>
        </svg>
      </div>
    `;

    const urlInput = this.querySelector('#field-rig-url');
    const chInput = this.querySelector('#field-channel');

    // Auto-extract URL & Channel if user pastes copied QR JSON
    urlInput?.addEventListener('input', () => {
      const val = urlInput.value.trim();
      if (val.startsWith('{') && val.endsWith('}')) {
        const parsed = parseConnectPayload(val);
        if (parsed) {
          urlInput.value = parsed.url;
          if (chInput) chInput.value = parsed.channel;
          this.rig.connect(parsed.url, parsed.channel);
          this.toast('Parsed Rig QR JSON — connecting…');
        }
      }
    });

    this.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (urlInput) urlInput.value = btn.dataset.preset;
        const ok = await this.rig.connect(btn.dataset.preset, chInput?.value);
        this.toast(ok ? 'Connected to LG Web rig' : this.rig.status.lastError || 'Connection failed');
      });
    });

    this.querySelector('#settings-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const ok = await this.rig.connect(urlInput?.value, chInput?.value);
      this.toast(ok ? 'Connected to LG Web rig' : this.rig.status.lastError || 'Could not reach rig');
    });

    this.querySelector('#scan-qr')?.addEventListener('click', () => this._startScan());
    this.querySelector('#btn-qr-close')?.addEventListener('click', () => this._stopScan());

    this.syncStatus();
  }

  async _startScan() {
    const overlay = this.querySelector('#qr-overlay');
    const video = this.querySelector('#qr-cam-video');
    const fallbackFrame = this.querySelector('#qr-fallback-frame');
    if (!overlay || !video) return;
    overlay.classList.add('open');

    this._scanner = new CameraQrScanner(video, {
      overlayEl: overlay,
      fallbackFrameEl: fallbackFrame,
      onDetect: async (parsed) => {
        this._stopScan();
        const urlInput = this.querySelector('#field-rig-url');
        const chInput = this.querySelector('#field-channel');
        if (urlInput) urlInput.value = parsed.url;
        if (chInput) chInput.value = parsed.channel;
        const ok = await this.rig.connect(parsed.url, parsed.channel);
        this.toast(ok ? `Connected via QR → ${parsed.url}` : 'QR read — check rig URL reachability');
      },
      onError: (msg) => {
        this._stopScan();
        this.toast(msg);
      },
    });

    const started = await this._scanner.start();
    if (!started) overlay.classList.remove('open');
  }

  _stopScan() {
    this._scanner?.stop();
    this._scanner = null;
    this.querySelector('#qr-overlay')?.classList.remove('open');
  }

  syncStatus() {
    const chip = this.querySelector('#set-status-chip');
    const icon = this.querySelector('#set-status-icon');
    const text = this.querySelector('#set-status-text');
    const diag = this.querySelector('#settings-diag');

    const st = this.rig.status;
    const online = this.rig.isConnected();
    const screens = this.rig.getScreenPeers();
    const count = screens.length || st.httpScreenCount;

    if (chip && icon && text) {
      chip.classList.toggle('connected', online);
      chip.classList.toggle('disconnected', !online);
      icon.textContent = online ? 'check' : 'close';
      text.textContent = online
        ? count > 0
          ? `Connected (${count} ${count === 1 ? 'Screen' : 'Screens'})`
          : 'Connected'
        : 'Not Connected';
    }

    if (diag) {
      const slotList = screens.length
        ? screens.map((p) => (p.screenIndex > 0 ? `+${p.screenIndex}` : String(p.screenIndex))).join(', ')
        : count > 0
        ? `${count} linked`
        : 'None';
      const restOk = st.http === 'connected';
      const wsOk = st.ws === 'connected';
      diag.innerHTML = `
        <span class="diag-chip ${restOk ? 'ok' : st.http === 'error' ? 'err' : ''}">
          <span class="material-symbols-outlined">${restOk ? 'check_circle' : 'http'}</span>
          REST: ${restOk ? `OK${st.latencyMs ? ` · ${st.latencyMs}ms` : ''}` : st.http}
        </span>
        <span class="diag-chip ${wsOk ? 'ok' : ''}">
          <span class="material-symbols-outlined">${wsOk ? 'bolt' : 'sync_disabled'}</span>
          WS: ${wsOk ? 'Live' : st.ws}
        </span>
        <span class="diag-chip ${count > 0 ? 'ok' : ''}">
          <span class="material-symbols-outlined">view_week</span>
          Screens: ${esc(slotList)}
        </span>
        ${st.lastError ? `<div class="diag-err-msg">${esc(st.lastError)}</div>` : ''}
      `;
    }
  }
}

customElements.define('lg-settings', LgSettings);
