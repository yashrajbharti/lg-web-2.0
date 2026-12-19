import { SAMPLE_KMLS } from '../../data/sampleKmls.js';

function esc(s) {
  return String(s || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export class HomePage extends HTMLElement {
  init({ rig, toast, goToPage }) {
    this.rig = rig;
    this.toast = toast;
    this.goToPage = goToPage;
    this.render();

    rig.on('status', () => this.syncStatus());
    rig.on('peers', () => this.syncStatus());
    rig.on('state', () => this.syncOrbitBtn());
  }

  render() {
    this.innerHTML = `
      <div class="home-container">
        <!-- Iconic Google 4-color LG webapp SVG Hero Logo (matching yashrajbharti/lg-web) -->
        <svg class="lg-hero-logo" viewBox="0 0 280 230" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="LG webapp">
          <g class="logo-l">
            <rect x="30" y="24" width="26" height="92" fill="#EA4335" />
            <rect x="30" y="116" width="26" height="26" fill="#4285F4" />
            <rect x="56" y="116" width="54" height="26" fill="#FBBC05" />
          </g>
          <g class="logo-g">
            <g transform="translate(132, 23)">
              <path fill="#EA4335" d="M60 23.6c8.9 0 16.9 3.1 23.2 9.1l17.4-17.4C90 5.5 76.3 0 60 0 36.5 0 16.2 13.5 6.4 33.1l20.2 15.7C31.4 34.4 44.5 23.6 60 23.6z"/>
              <path fill="#4285F4" d="M117.6 61.4c0-4.2-.4-8.3-1.1-12.2H60v23.2h32.3c-1.4 7.5-5.6 13.8-12 18.1l18.6 14.4c10.9-10 18.7-24.8 18.7-43.5z"/>
              <path fill="#FBBC05" d="M26.6 71.2c-1.2-3.5-1.8-7.3-1.8-11.2s.7-7.7 1.8-11.2L6.4 33.1C2.3 41.2 0 50.3 0 60s2.3 18.8 6.4 26.9l20.2-15.7z"/>
              <path fill="#34A853" d="M60 120c16.2 0 29.8-5.4 39.7-14.6L81.1 91c-5.4 3.6-12.4 5.8-21.1 5.8-15.5 0-28.6-10.8-33.4-25.2L6.4 86.9C16.2 106.5 36.5 120 60 120z"/>
            </g>
          </g>
          <text
            x="140"
            y="206"
            text-anchor="middle"
            fill="#A1A3A5"
            font-family="Roboto, sans-serif"
            font-size="48"
            font-weight="400"
            letter-spacing="-1"
          >webapp</text>
        </svg>

        <!-- Exact inline Status + Outlined Assist Chip -->
        <div class="status-row">
          <span class="status-label">Status:</span>
          <button type="button" class="md-assist-chip disconnected" id="home-status-chip">
            <span class="material-symbols-outlined chip-icon" id="home-status-icon">close</span>
            <span id="home-status-text">Not Connected</span>
          </button>
        </div>

        <!-- Primary Elevated CTA Button -->
        <button type="button" class="md-elevated-btn" id="btn-home-send-kml">
          Send KML
        </button>

        <!-- Compact Quick Orbit / Planet Trigger (stays subtle & uncluttered) -->
        <div class="home-quick-row">
          <button type="button" class="home-mini-chip" id="btn-home-orbit">
            <span class="material-symbols-outlined">360</span>
            <span id="lbl-home-orbit">360° Orbit</span>
          </button>
          <button type="button" class="home-mini-chip" id="btn-home-vit">
            <span class="material-symbols-outlined">hub</span>
            <span>VIT Pune</span>
          </button>
        </div>
      </div>

      <!-- Native M3 KML Picker Dialog -->
      <dialog class="md-dialog" id="home-kml-dialog">
        <div class="md-dialog-title">Send KML to LG Web</div>
        <div class="md-dialog-body">
          <label class="kml-pick-btn" for="home-kml-file">
            <span class="material-symbols-outlined" style="color:var(--md-sys-color-primary);">upload_file</span>
            <span>
              <strong>Upload .kml from device</strong>
              <small>Choose any KML file to render across all screens</small>
            </span>
            <input type="file" id="home-kml-file" accept=".kml,.xml" hidden />
          </label>
          ${SAMPLE_KMLS.map(
            (s, i) => `
            <button type="button" class="kml-pick-btn" data-home-kml="${i}">
              <span class="material-symbols-outlined" style="color:var(--md-sys-color-primary);">${s.icon}</span>
              <span>
                <strong>${esc(s.title)}</strong>
                <small>${esc(s.sub)}</small>
              </span>
            </button>`
          ).join('')}
        </div>
        <div class="md-dialog-actions">
          <button type="button" class="md-text-btn" id="btn-close-kml-dlg">Close</button>
        </div>
      </dialog>
    `;

    const dialog = this.querySelector('#home-kml-dialog');

    this.querySelector('#home-status-chip')?.addEventListener('click', () => {
      this.goToPage(4); // Settings
    });

    this.querySelector('#btn-home-send-kml')?.addEventListener('click', () => {
      dialog?.showModal();
    });

    this.querySelector('#btn-close-kml-dlg')?.addEventListener('click', () => {
      dialog?.close();
    });

    dialog?.addEventListener('click', (e) => {
      if (e.target === dialog) dialog.close();
    });

    this.querySelector('#home-kml-file')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      dialog?.close();
      try {
        const text = await file.text();
        await this.rig.sendKml(text, file.name);
        this.toast(`Sent "${file.name}" to LG Web rig`);
      } catch (err) {
        this.toast(err.message || 'Could not send KML — check Settings');
      }
    });

    this.querySelectorAll('[data-home-kml]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const s = SAMPLE_KMLS[Number(btn.dataset.homeKml)];
        dialog?.close();
        if (!s) return;
        try {
          if (s.planet && s.planet !== this.rig.state.planet) {
            await this.rig.setPlanet(s.planet);
          }
          await this.rig.sendKml(s.kml, s.fileName);
          this.toast(`Sent "${s.title}" to all screens`);
        } catch (err) {
          this.toast(err.message || 'Could not send KML — check Settings');
        }
      });
    });

    this.querySelector('#btn-home-orbit')?.addEventListener('click', async () => {
      try {
        if (this.rig.state.rigOrbit?.active) {
          await this.rig.stopOrbit();
          this.toast('Stopped 360° Orbit');
        } else {
          await this.rig.startOrbit({ label: 'LG Web 360° Orbit' });
          this.toast('Started 360° Orbit across all screens');
        }
      } catch (err) {
        this.toast(err.message || 'Connect to rig first');
      }
    });

    this.querySelector('#btn-home-vit')?.addEventListener('click', async () => {
      try {
        await this.rig.flyTo({
          lat: 18.4637,
          lng: 73.8683,
          elevation: 3500,
          zoom: 15.6,
          tilt: 60,
          bearing: 22,
          planet: 'earth',
        });
        this.toast('Flying to VIT Pune LG Lab');
      } catch (err) {
        this.toast(err.message || 'Connect to rig first');
      }
    });

    this.syncStatus();
    this.syncOrbitBtn();
  }

  syncStatus() {
    const chip = this.querySelector('#home-status-chip');
    const icon = this.querySelector('#home-status-icon');
    const text = this.querySelector('#home-status-text');
    if (!chip || !icon || !text) return;

    const online = this.rig.isConnected();
    const screens = this.rig.getScreenPeers().length || this.rig.status.httpScreenCount;

    chip.classList.toggle('connected', online);
    chip.classList.toggle('disconnected', !online);
    icon.textContent = online ? 'check' : 'close';
    text.textContent = online
      ? screens > 0
        ? `Connected (${screens} ${screens === 1 ? 'Screen' : 'Screens'})`
        : 'Connected'
      : 'Not Connected';
  }

  syncOrbitBtn() {
    const btn = this.querySelector('#btn-home-orbit');
    const lbl = this.querySelector('#lbl-home-orbit');
    const active = Boolean(this.rig.state.rigOrbit?.active);
    btn?.classList.toggle('active', active);
    if (lbl) lbl.textContent = active ? 'Stop Orbit' : '360° Orbit';
  }
}

customElements.define('home-page', HomePage);
