import { CameraQrScanner, parseConnectPayload } from '../qrScanner.js';

function esc(s) {
  return String(s || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export class LgConnectView extends HTMLElement {
  init({ rig, toast }) {
    this.rig = rig;
    this.toast = toast;
    this._scanner = null;
    this._scanning = false;
    this._unsubs = [];

    this.render();
    this._unsubs.push(
      rig.on('status', () => this.renderStatus()),
      rig.on('peers', () => this.renderStatus()),
      rig.on('logs', () => this.renderLogs())
    );
  }

  disconnectedCallback() {
    this._stopScan();
    this._unsubs?.forEach((fn) => fn());
  }

  render() {
    const qrSupported = CameraQrScanner.isSupported();
    this.innerHTML = `
      <div class="view-stack">
        <!-- Camera QR Scanner Card -->
        <section class="m3-card">
          <div class="section-head">
            <span>Scan LG Web Rig QR</span>
            <span class="mono-dim">ZERO SSH</span>
          </div>
          <p class="card-sub">
            Open <strong>Rig API</strong> on your <code>lg-web-3d</code> rig and scan the Phone Controller QR code.
          </p>
          <div class="qr-viewport" id="qr-viewport" style="display:none;">
            <video id="qr-video" playsinline muted></video>
            <div class="qr-reticle"></div>
          </div>
          <div class="qr-actions">
            <button type="button" class="m3-pill-btn primary" id="btn-toggle-scan" style="flex:1; justify-content:center;">
              <span class="ms ms-sm">qr_code_scanner</span>
              <span id="lbl-toggle-scan">Scan QR with Camera</span>
            </button>
          </div>
          ${
            !qrSupported
              ? `<div class="tiny-note">Tip: Live in-browser QR scanning uses Chrome’s <code>BarcodeDetector</code>. On Safari/iOS, paste the ngrok URL or copied QR JSON below.</div>`
              : ''
          }
        </section>

        <!-- Manual URL / Channel Form -->
        <section class="m3-card">
          <div class="section-head">
            <span>Rig Connection</span>
            <span class="mono-dim" id="conn-latency">—</span>
          </div>

          <label class="field-label" for="input-rig-url">Rig URL (or paste copied QR JSON)</label>
          <input
            type="text"
            class="m3-input"
            id="input-rig-url"
            value="${esc(this.rig.rigUrl)}"
            placeholder="https://xxxx.ngrok-free.app or http://192.168.1.33:3000"
            autocomplete="off"
            spellcheck="false"
          />

          <label class="field-label" for="input-rig-channel" style="margin-top:10px;">Sync Channel ID</label>
          <input
            type="text"
            class="m3-input"
            id="input-rig-channel"
            value="${esc(this.rig.channel)}"
            placeholder="panoglobe-sync-v1"
            autocomplete="off"
            spellcheck="false"
          />

          <div class="quick-url-chips">
            <button type="button" class="m3-chip-btn sm" data-preset="http://127.0.0.1:5173">Dev :5173</button>
            <button type="button" class="m3-chip-btn sm" data-preset="http://localhost:3000">Server :3000</button>
          </div>

          <div class="conn-btn-row">
            <button type="button" class="m3-pill-btn primary" id="btn-connect-rig" style="flex:1; justify-content:center;">
              <span class="ms ms-sm">bolt</span> Connect &amp; Sync
            </button>
            <button type="button" class="m3-pill-btn" id="btn-disconnect-rig">Disconnect</button>
          </div>

          <div class="conn-diag" id="conn-diag"></div>
        </section>

        <!-- Live Incoming Rig Command Log -->
        <section class="m3-card">
          <div class="section-head">
            <span>Live Rig Activity</span>
            <span class="mono-dim">WS FEED</span>
          </div>
          <div class="log-list" id="conn-log-list"></div>
        </section>
      </div>
    `;

    const urlInput = this.querySelector('#input-rig-url');
    const chInput = this.querySelector('#input-rig-channel');

    // Auto-extract URL & Channel if user pastes JSON directly from LG Web's "Copy QR JSON" button!
    urlInput?.addEventListener('input', () => {
      const val = urlInput.value.trim();
      if (val.startsWith('{') && val.endsWith('}')) {
        const parsed = parseConnectPayload(val);
        if (parsed) {
          urlInput.value = parsed.url;
          if (chInput) chInput.value = parsed.channel;
          this.toast('Parsed Rig QR JSON — connecting…', 'ok');
          this.rig.connect(parsed.url, parsed.channel);
        }
      }
    });

    this.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (urlInput) urlInput.value = btn.dataset.preset;
        this.rig.connect(btn.dataset.preset, chInput?.value || 'panoglobe-sync-v1');
      });
    });

    this.querySelector('#btn-connect-rig')?.addEventListener('click', async () => {
      const ok = await this.rig.connect(urlInput?.value, chInput?.value);
      this.toast(ok ? 'Connected to LG Web rig!' : this.rig.status.lastError || 'Could not reach rig', ok ? 'ok' : 'err');
    });

    this.querySelector('#btn-disconnect-rig')?.addEventListener('click', () => {
      this.rig.disconnect();
      this.toast('Disconnected from rig', 'info');
    });

    this.querySelector('#btn-toggle-scan')?.addEventListener('click', () => {
      if (this._scanning) this._stopScan();
      else this._startScan();
    });

    this.renderStatus();
    this.renderLogs();
  }

  async _startScan() {
    const viewport = this.querySelector('#qr-viewport');
    const video = this.querySelector('#qr-video');
    const lbl = this.querySelector('#lbl-toggle-scan');
    if (!video || !viewport) return;

    viewport.style.display = 'block';
    this._scanner = new CameraQrScanner(video, {
      onDetect: async (parsed) => {
        this._stopScan();
        const urlInput = this.querySelector('#input-rig-url');
        const chInput = this.querySelector('#input-rig-channel');
        if (urlInput) urlInput.value = parsed.url;
        if (chInput) chInput.value = parsed.channel;
        const ok = await this.rig.connect(parsed.url, parsed.channel);
        this.toast(ok ? `QR Connected → ${parsed.url}` : 'QR read — check rig server reachability', ok ? 'ok' : 'warn');
      },
      onError: (msg) => {
        this._stopScan();
        this.toast(msg, 'warn');
      },
    });

    const started = await this._scanner.start();
    if (started) {
      this._scanning = true;
      if (lbl) lbl.textContent = 'Stop Camera';
    } else {
      viewport.style.display = 'none';
    }
  }

  _stopScan() {
    this._scanning = false;
    this._scanner?.stop();
    this._scanner = null;
    const viewport = this.querySelector('#qr-viewport');
    const lbl = this.querySelector('#lbl-toggle-scan');
    if (viewport) viewport.style.display = 'none';
    if (lbl) lbl.textContent = 'Scan QR with Camera';
  }

  renderStatus() {
    const diag = this.querySelector('#conn-diag');
    const latEl = this.querySelector('#conn-latency');
    if (!diag) return;

    const st = this.rig.status;
    const screens = this.rig.getScreenPeers();
    if (latEl) latEl.textContent = st.latencyMs ? `${st.latencyMs} ms` : '—';

    const screenTags = screens.length
      ? screens.map((p) => `<span class="screen-chip">${p.screenIndex > 0 ? '+' + p.screenIndex : p.screenIndex}</span>`).join('')
      : `<span class="mono-dim">${st.httpScreenCount || 0} linked</span>`;

    diag.innerHTML = `
      <div class="diag-row">
        <span>REST API</span>
        <strong class="${st.http === 'connected' ? 'txt-ok' : st.http === 'error' ? 'txt-err' : 'txt-dim'}">
          ${st.http.toUpperCase()}
        </strong>
      </div>
      <div class="diag-row">
        <span>WebSocket (/lgws)</span>
        <strong class="${st.ws === 'connected' ? 'txt-ok' : 'txt-dim'}">${st.ws.toUpperCase()}</strong>
      </div>
      <div class="diag-row">
        <span>Rig Screens</span>
        <span style="display:flex;gap:4px;align-items:center;">${screenTags}</span>
      </div>
      ${st.lastError ? `<div class="diag-err">${esc(st.lastError)}</div>` : ''}
    `;
  }

  renderLogs() {
    const el = this.querySelector('#conn-log-list');
    if (!el) return;
    if (!this.rig.logs.length) {
      el.innerHTML = `<div class="empty-note">Commands executed on the rig will appear here live.</div>`;
      return;
    }
    el.innerHTML = this.rig.logs
      .slice(0, 10)
      .map(
        (l) => `
      <div class="log-row">
        <span class="log-time">${esc(l.time)}</span>
        <span class="log-act">${esc(l.action)}</span>
        <span class="log-sum">${esc(l.summary)}</span>
      </div>`
      )
      .join('');
  }
}

customElements.define('lg-connect-view', LgConnectView);
