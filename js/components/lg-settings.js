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

      <!-- Original lg-web style Fullscreen Camera QR Scanner Overlay -->
      <div class="qr-fullscreen" id="qr-overlay">
        <video id="qr-cam-video" playsinline muted></video>
        <svg class="qr-fallback-frame" id="qr-fallback-frame" viewBox="0 0 100 100" fill="none" aria-hidden="true" style="display:none;">
          <path d="M22 4H10A6 6 0 0 0 4 10V22" stroke="#bbdeff" stroke-width="3.5" stroke-linecap="round"/>
          <path d="M78 4H90A6 6 0 0 1 96 10V22" stroke="#bbdeff" stroke-width="3.5" stroke-linecap="round"/>
          <path d="M22 96H10A6 6 0 0 1 4 90V78" stroke="#bbdeff" stroke-width="3.5" stroke-linecap="round"/>
          <path d="M78 96H90A6 6 0 0 0 96 90V78" stroke="#bbdeff" stroke-width="3.5" stroke-linecap="round"/>
        </svg>
        <div class="qr-scan-caption">Scan QR from LG Web Rig API</div>
        <button type="button" class="qr-close-btn" id="btn-qr-close" aria-label="Close scanner">
          <span class="material-symbols-outlined">close</span>
        </button>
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
