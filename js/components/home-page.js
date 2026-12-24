import { SAMPLE_KMLS } from '../../data/sampleKmls.js';

function esc(s) {
  return String(s || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function formatShortUtc(ms) {
  if (!Number.isFinite(ms)) return '';
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.toISOString().slice(0, 10)} ${d.toISOString().slice(11, 19)} UTC`;
}

export class HomePage extends HTMLElement {
  init({ rig, toast, goToPage }) {
    this.rig = rig;
    this.toast = toast;
    this.goToPage = goToPage;
    this.render();

    rig.on('status', () => this.syncStatus());
    rig.on('peers', () => this.syncStatus());
    rig.on('state', () => {
      this.syncActiveKml();
      this.syncPlaybackBar();
    });
  }

  render() {
    this.innerHTML = `
      <div class="home-container">
        <!-- Iconic Google 4-color Gradient Mesh LG web 2.0 SVG Hero Logo -->
        <svg class="lg-hero-logo" viewBox="0 0 280 230" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="LG web 2.0">
          <defs>
            <!-- Exact L silhouette clip -->
            <clipPath id="lg-l-clip">
              <path d="M30 24 H56 V116 H110 V142 H30 Z" />
            </clipPath>

            <!-- Smooth 4-color mesh gradients for L (Red top -> Blue corner -> Green/Yellow foot) -->
            <linearGradient id="lg-l-base" x1="30" y1="24" x2="110" y2="142" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#EA4335" />
              <stop offset="48%" stop-color="#E5485B" />
              <stop offset="68%" stop-color="#4285F4" />
              <stop offset="84%" stop-color="#34A853" />
              <stop offset="100%" stop-color="#FBBC05" />
            </linearGradient>
            <radialGradient id="lg-l-red" cx="43" cy="36" r="68" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#EA4335" stop-opacity="1" />
              <stop offset="58%" stop-color="#EA4335" stop-opacity="0.96" />
              <stop offset="85%" stop-color="#F05446" stop-opacity="0.45" />
              <stop offset="100%" stop-color="#EA4335" stop-opacity="0" />
            </radialGradient>
            <radialGradient id="lg-l-blue" cx="38" cy="134" r="46" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#4285F4" stop-opacity="1" />
              <stop offset="52%" stop-color="#4285F4" stop-opacity="0.95" />
              <stop offset="82%" stop-color="#3B8BF5" stop-opacity="0.45" />
              <stop offset="100%" stop-color="#4285F4" stop-opacity="0" />
            </radialGradient>
            <radialGradient id="lg-l-green" cx="74" cy="132" r="30" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#34A853" stop-opacity="0.82" />
              <stop offset="58%" stop-color="#34A853" stop-opacity="0.38" />
              <stop offset="100%" stop-color="#34A853" stop-opacity="0" />
            </radialGradient>
            <radialGradient id="lg-l-yellow" cx="108" cy="129" r="48" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#FBBC05" stop-opacity="1" />
              <stop offset="54%" stop-color="#FBBC05" stop-opacity="0.96" />
              <stop offset="84%" stop-color="#F9C11C" stop-opacity="0.45" />
              <stop offset="100%" stop-color="#FBBC05" stop-opacity="0" />
            </radialGradient>

            <!-- Exact unified Google G silhouette clip (zero internal seams) -->
            <clipPath id="lg-g-clip">
              <path d="M116.5 49.2 H60 V72.4 H92.3 C90.9 79.9 86.7 86.2 80.3 90.5 C74.9 94.1 68.7 96.8 60 96.8 C44.5 96.8 31.4 86.0 26.6 71.2 C25.4 67.7 24.8 63.9 24.8 60 C24.8 56.1 25.5 52.3 26.6 48.8 C31.4 34.4 44.5 23.6 60 23.6 C68.9 23.6 76.9 26.7 83.2 32.7 L100.6 15.3 C90 5.5 76.3 0 60 0 C36.5 0 16.2 13.5 6.4 33.1 C2.3 41.2 0 50.3 0 60 C0 69.7 2.3 78.8 6.4 86.9 C16.2 106.5 36.5 120 60 120 C76.2 120 89.8 114.6 99.7 105.4 C110.6 95.4 117.6 80.6 117.6 61.4 C117.6 57.2 117.2 53.1 116.5 49.2 Z" />
            </clipPath>

            <!-- Iconic Google Gradient G mesh pools -->
            <radialGradient id="lg-g-green" cx="50" cy="116" r="68" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#34A853" stop-opacity="1" />
              <stop offset="50%" stop-color="#34A853" stop-opacity="0.96" />
              <stop offset="78%" stop-color="#2BB673" stop-opacity="0.48" />
              <stop offset="100%" stop-color="#4285F4" stop-opacity="0" />
            </radialGradient>
            <radialGradient id="lg-g-yellow" cx="8" cy="70" r="62" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#FBBC05" stop-opacity="1" />
              <stop offset="46%" stop-color="#FBBC05" stop-opacity="0.96" />
              <stop offset="74%" stop-color="#F9B80A" stop-opacity="0.48" />
              <stop offset="100%" stop-color="#FBBC05" stop-opacity="0" />
            </radialGradient>
            <radialGradient id="lg-g-red" cx="52" cy="6" r="72" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#EA4335" stop-opacity="1" />
              <stop offset="52%" stop-color="#EA4335" stop-opacity="1" />
              <stop offset="80%" stop-color="#F25C2A" stop-opacity="0.54" />
              <stop offset="100%" stop-color="#EA4335" stop-opacity="0" />
            </radialGradient>
            <radialGradient id="lg-g-red-tip" cx="94" cy="16" r="48" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#EA4335" stop-opacity="1" />
              <stop offset="72%" stop-color="#EA4335" stop-opacity="1" />
              <stop offset="100%" stop-color="#EA4335" stop-opacity="0" />
            </radialGradient>
            <linearGradient id="lg-g-blue-bar" x1="88" y1="49" x2="88" y2="110" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#4285F4" stop-opacity="1" />
              <stop offset="50%" stop-color="#4285F4" stop-opacity="1" />
              <stop offset="78%" stop-color="#4285F4" stop-opacity="0.58" />
              <stop offset="100%" stop-color="#4285F4" stop-opacity="0" />
            </linearGradient>
          </defs>

          <g class="logo-l">
            <g clip-path="url(#lg-l-clip)">
              <rect x="28" y="22" width="84" height="122" fill="url(#lg-l-base)" />
              <rect x="28" y="22" width="84" height="122" fill="url(#lg-l-red)" />
              <rect x="28" y="22" width="84" height="122" fill="url(#lg-l-yellow)" />
              <rect x="28" y="22" width="84" height="122" fill="url(#lg-l-green)" />
              <rect x="28" y="22" width="84" height="122" fill="url(#lg-l-blue)" />
            </g>
          </g>
          <g class="logo-g">
            <g transform="translate(132, 23)">
              <g clip-path="url(#lg-g-clip)">
                <rect x="-2" y="-2" width="122" height="124" fill="#4285F4" />
                <rect x="-2" y="-2" width="122" height="124" fill="url(#lg-g-green)" />
                <rect x="-2" y="-2" width="122" height="124" fill="url(#lg-g-yellow)" />
                <rect x="-2" y="-2" width="122" height="124" fill="url(#lg-g-red)" />
                <rect x="40" y="-2" width="80" height="44" fill="url(#lg-g-red-tip)" />
                <rect x="56" y="44" width="64" height="72" fill="url(#lg-g-blue-bar)" />
              </g>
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
          >web 2.0</text>
        </svg>

        <!-- Exact inline Status + Outlined Assist Chip -->
        <div class="status-row">
          <span class="status-label">Status:</span>
          <button type="button" class="md-assist-chip disconnected" id="home-status-chip">
            <span class="material-symbols-outlined chip-icon" id="home-status-icon">close</span>
            <span id="home-status-text">Not Connected</span>
          </button>
        </div>

        <!-- Direct Upload KML/KMZ + Individual 1-Tap KML Buttons (No Modal Dialog) -->
        <div class="home-kml-actions">
          <label class="md-elevated-btn home-upload-btn" for="home-kml-file">
            <span class="material-symbols-outlined" style="font-size:20px;">upload_file</span>
            <span>Upload KML / KMZ</span>
            <input type="file" id="home-kml-file" accept=".kml,.kmz,.xml" hidden />
          </label>

          <div class="home-kml-grid">
            ${SAMPLE_KMLS.map(
              (s, i) => `
              <button type="button" class="home-kml-btn" data-home-kml="${i}" title="${esc(s.title)}">
                <span class="material-symbols-outlined">${s.icon}</span>
                <span>${esc(s.shortTitle || s.title)}</span>
              </button>`
            ).join('')}
          </div>

          <!-- Contextual Live Timeline / Tour Remote Controls (auto-appears when active on LG Earth) -->
          <div class="home-playback-bar" id="home-playback-bar" hidden>
            <div class="home-pb-pill" id="home-tl-pill" hidden>
              <span class="material-symbols-outlined home-pb-icon">timeline</span>
              <div class="home-pb-meta">
                <span class="home-pb-label">KML Timeline</span>
                <span class="home-pb-sub" id="home-tl-clock">Playing</span>
              </div>
              <button type="button" class="home-pb-btn" id="home-tl-toggle" title="Play / Pause KML Timeline">
                <span class="material-symbols-outlined" id="home-tl-toggle-icon">pause</span>
                <span id="home-tl-toggle-text">Pause</span>
              </button>
            </div>

            <div class="home-pb-pill" id="home-tour-pill" hidden>
              <span class="material-symbols-outlined home-pb-icon">movie</span>
              <div class="home-pb-meta">
                <span class="home-pb-label" id="home-tour-name">KML Tour</span>
                <span class="home-pb-sub" id="home-tour-step">Playing</span>
              </div>
              <button type="button" class="home-pb-btn" id="home-tour-toggle" title="Play / Pause Tour">
                <span class="material-symbols-outlined" id="home-tour-toggle-icon">pause</span>
              </button>
              <button type="button" class="home-pb-btn danger" id="home-tour-stop" title="Stop Tour">
                <span class="material-symbols-outlined">stop</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    this.querySelector('#home-status-chip')?.addEventListener('click', () => {
      this.goToPage(4); // Settings
    });

    this.querySelector('#home-kml-file')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      try {
        if (file.name.toLowerCase().endsWith('.kmz')) {
          await this.rig.sendKmzFile(file);
        } else {
          const text = await file.text();
          await this.rig.sendKml(text, file.name);
        }
        this.toast(`Sent "${file.name}" to LG Earth`);
      } catch (err) {
        this.toast(err.message || 'Could not send KML — check Settings');
      }
    });

    this.querySelectorAll('[data-home-kml]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const s = SAMPLE_KMLS[Number(btn.dataset.homeKml)];
        if (!s) return;
        this.rig.state.lastKmlName = s.fileName;
        this.syncActiveKml();
        try {
          if (s.planet && s.planet !== this.rig.state.planet) {
            await this.rig.setPlanet(s.planet);
          }
          await this.rig.sendKml(s.kml, s.fileName, {
            autoPlayTour: s.autoPlayTour,
            replace: true,
          });
          this.toast(`Sent "${s.title}" to all screens`);
        } catch (err) {
          this.toast(err.message || 'Could not send KML — check Settings');
        }
      });
    });

    this.querySelector('#home-tl-toggle')?.addEventListener('click', async () => {
      try {
        const wasPlaying = Boolean(this.rig.state.kmlTimeline?.playing);
        await this.rig.toggleTimeline();
        this.toast(wasPlaying ? 'Timeline Paused' : 'Timeline Playing');
      } catch (err) {
        this.toast(err.message || 'Could not control timeline');
      }
    });

    this.querySelector('#home-tour-toggle')?.addEventListener('click', async () => {
      try {
        await this.rig.tourControl('toggle');
      } catch (err) {
        this.toast(err.message || 'Could not control tour');
      }
    });

    this.querySelector('#home-tour-stop')?.addEventListener('click', async () => {
      try {
        await this.rig.tourControl('stop');
        this.toast('Stopped KML Tour');
      } catch (err) {
        this.toast(err.message || 'Could not stop tour');
      }
    });

    this.syncStatus();
    this.syncActiveKml();
    this.syncPlaybackBar();
  }

  syncPlaybackBar() {
    const bar = this.querySelector('#home-playback-bar');
    const tlPill = this.querySelector('#home-tl-pill');
    const tourPill = this.querySelector('#home-tour-pill');
    if (!bar) return;

    const tl = this.rig.state.kmlTimeline;
    const tour = this.rig.state.kmlTour;
    const showTl = Boolean(tl?.active);
    const showTour = Boolean(tour?.active);

    bar.hidden = !showTl && !showTour;

    if (tlPill) {
      tlPill.hidden = !showTl;
      if (showTl) {
        const clockEl = this.querySelector('#home-tl-clock');
        const iconEl = this.querySelector('#home-tl-toggle-icon');
        const textEl = this.querySelector('#home-tl-toggle-text');
        const btnEl = this.querySelector('#home-tl-toggle');
        if (clockEl) clockEl.textContent = formatShortUtc(tl.currentMs) || (tl.playing ? 'Playing' : 'Paused');
        if (iconEl) iconEl.textContent = tl.playing ? 'pause' : 'play_arrow';
        if (textEl) textEl.textContent = tl.playing ? 'Pause' : 'Play';
        btnEl?.classList.toggle('active', Boolean(tl.playing));
      }
    }

    if (tourPill) {
      tourPill.hidden = !showTour;
      if (showTour) {
        const nameEl = this.querySelector('#home-tour-name');
        const stepEl = this.querySelector('#home-tour-step');
        const iconEl = this.querySelector('#home-tour-toggle-icon');
        const btnEl = this.querySelector('#home-tour-toggle');
        if (nameEl) nameEl.textContent = tour.tourName || 'KML Tour';
        if (stepEl) {
          const stepNum = Math.min(tour.totalSteps || 1, (tour.stepIndex || 0) + 1);
          stepEl.textContent = `Step ${stepNum}/${tour.totalSteps || 1}`;
        }
        if (iconEl) iconEl.textContent = tour.playing ? 'pause' : 'play_arrow';
        btnEl?.classList.toggle('active', Boolean(tour.playing));
      }
    }
  }

  syncActiveKml() {
    const activeFile = this.rig.state.lastKmlName || null;
    this.querySelectorAll('[data-home-kml]').forEach((btn) => {
      const s = SAMPLE_KMLS[Number(btn.dataset.homeKml)];
      const isSelected = Boolean(s && activeFile && activeFile === s.fileName);
      btn.classList.toggle('active', isSelected);
    });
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
}

customElements.define('home-page', HomePage);
