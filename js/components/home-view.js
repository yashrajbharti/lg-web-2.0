import { PLANETS } from '../../data/themes.js';
import { QUICK_DESTINATIONS } from '../../data/places.js';
import { SAMPLE_KMLS } from '../../data/sampleKmls.js';
import { zoomToRangeKm } from '../rigClient.js';

const MARS_SVG = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="9.2" cy="9.5" r="1.9"/><circle cx="15.3" cy="13.8" r="1.3"/><path d="M7.5 16.2c2.2-1 5.8-1 8.8.4"/></svg>`;

function esc(s) {
  return String(s || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export class LgHomeView extends HTMLElement {
  init({ rig, toast, navigate }) {
    this.rig = rig;
    this.toast = toast;
    this.navigate = navigate;
    this._unsubs = [];
    this.render();

    this._unsubs.push(
      rig.on('status', () => this.renderHero()),
      rig.on('peers', () => this.renderHero()),
      rig.on('camera', () => this.renderTelemetry()),
      rig.on('state', () => this.render())
    );
  }

  disconnectedCallback() {
    this._unsubs?.forEach((fn) => fn());
  }

  render() {
    const st = this.rig.state;
    const planet = st.planet || 'earth';
    const orbiting = Boolean(st.rigOrbit?.active);
    const dests = QUICK_DESTINATIONS[planet] || QUICK_DESTINATIONS.earth;

    this.innerHTML = `
      <div class="view-stack">
        <section class="hero-card" id="home-hero"></section>

        <section class="m3-card">
          <div class="section-head">
            <span>Celestial Body</span>
            <span class="mono-dim">${planet.toUpperCase()}</span>
          </div>
          <div class="seg-group cols-3" id="home-planet-seg">
            <button type="button" class="seg-btn${planet === 'earth' ? ' active' : ''}" data-planet="earth">
              <span class="ms ms-sm">public</span> Earth
            </button>
            <button type="button" class="seg-btn${planet === 'moon' ? ' active' : ''}" data-planet="moon">
              <span class="ms ms-sm">dark_mode</span> Moon
            </button>
            <button type="button" class="seg-btn${planet === 'mars' ? ' active' : ''}" data-planet="mars">
              <span class="ms ms-sm ms-svg">${MARS_SVG}</span> Mars
            </button>
          </div>
        </section>

        <section class="m3-card">
          <div class="section-head">
            <span>Quick Rig Actions</span>
            <span class="mono-dim">${st.rig.mode.toUpperCase()}</span>
          </div>
          <div class="quick-grid">
            <button type="button" class="action-tile${orbiting ? ' active' : ''}" data-act="orbit">
              <span class="ms">${orbiting ? 'stop_circle' : '360'}</span>
              <strong>${orbiting ? 'Stop Orbit' : '360° Orbit'}</strong>
              <small>${orbiting ? esc(st.rigOrbit.label || 'Active') : 'Spin around view'}</small>
            </button>
            <button type="button" class="action-tile" data-act="send-hubs">
              <span class="ms">hub</span>
              <strong>LG Hubs KML</strong>
              <small>VIT Pune &amp; Lleida</small>
            </button>
            <button type="button" class="action-tile" data-act="reset">
              <span class="ms">restart_alt</span>
              <strong>${PLANETS[planet]?.resetLabel || 'Whole Earth'}</strong>
              <small>Reset camera</small>
            </button>
            <button type="button" class="action-tile danger" data-act="clean">
              <span class="ms">cleaning_services</span>
              <strong>Clean Rig</strong>
              <small>KML, Logo, Balloon</small>
            </button>
          </div>
        </section>

        <section class="m3-card">
          <div class="section-head">
            <span>${PLANETS[planet]?.label || 'Earth'} Destinations</span>
            <button type="button" class="text-link-btn" data-go="steer">Search all →</button>
          </div>
          <div class="dest-grid">
            ${dests
              .map(
                (d, i) => `
              <button type="button" class="dest-card" data-dest-idx="${i}">
                <span class="dest-icon"><span class="ms ms-sm">${d.icon || 'place'}</span></span>
                <span class="dest-text">
                  <strong>${esc(d.name)}</strong>
                  <small>${esc(d.sub)}</small>
                </span>
              </button>`
              )
              .join('')}
          </div>
        </section>
      </div>
    `;

    this.renderHero();

    this.querySelector('#home-planet-seg')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-planet]');
      if (!btn) return;
      this.rig.setPlanet(btn.dataset.planet);
      this.toast(`Switched rig to ${PLANETS[btn.dataset.planet]?.label}`, 'ok');
    });

    this.querySelector('[data-go="steer"]')?.addEventListener('click', () => this.navigate('steer'));

    this.querySelectorAll('[data-act]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const act = btn.dataset.act;
        try {
          if (act === 'orbit') {
            if (this.rig.state.rigOrbit?.active) {
              await this.rig.stopOrbit();
              this.toast('Stopped 360° Orbit', 'info');
            } else {
              await this.rig.startOrbit({ label: 'Phone 360° Orbit' });
              this.toast('Started 360° Orbit across all screens', 'ok');
            }
          } else if (act === 'send-hubs') {
            const hubs = SAMPLE_KMLS[0];
            if (this.rig.state.planet !== 'earth') await this.rig.setPlanet('earth');
            await this.rig.sendKml(hubs.kml, hubs.fileName);
            this.toast('Sent LG Global Hubs (VIT Pune) KML', 'ok');
          } else if (act === 'reset') {
            await this.rig.resetView();
            this.toast(`Reset to ${PLANETS[planet]?.resetLabel}`, 'ok');
          } else if (act === 'clean') {
            await this.rig.cleanAll();
            this.toast('Cleaned KML, Logo & Balloon', 'ok');
          }
        } catch (err) {
          this.toast(err.message || 'Rig command failed — check Connect tab', 'err');
        }
      });
    });

    this.querySelectorAll('[data-dest-idx]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const d = dests[Number(btn.dataset.destIdx)];
        if (!d) return;
        try {
          await this.rig.flyTo(d);
          this.toast(`Flying rig → ${d.name}`, 'ok');
        } catch (err) {
          this.toast(err.message || 'Failed to fly — check Connect tab', 'err');
        }
      });
    });
  }

  renderHero() {
    const hero = this.querySelector('#home-hero');
    if (!hero) return;
    const screens = this.rig.getScreenPeers();
    const wsOk = this.rig.status.ws === 'connected';
    const httpOk = this.rig.status.http === 'connected';
    const online = wsOk || httpOk;
    const count = screens.length || this.rig.status.httpScreenCount;

    const chips = screens.length
      ? screens
          .slice(0, 7)
          .map((p) => `<span class="screen-chip">${p.screenIndex > 0 ? '+' + p.screenIndex : p.screenIndex}</span>`)
          .join('')
      : '';

    hero.innerHTML = `
      <div class="hero-top">
        <div class="hero-status">
          <span class="status-dot ${online ? 'ok' : 'warn'}"></span>
          <div>
            <div class="hero-title">${online ? 'Connected to LG Web Rig' : 'Not Connected to Rig'}</div>
            <div class="hero-sub">${esc(this.rig.rigUrl)} · <code>${esc(this.rig.channel)}</code></div>
          </div>
        </div>
        <button type="button" class="m3-pill-btn ${online ? '' : 'primary'}" id="hero-connect-btn">
          <span class="ms ms-sm">${online ? 'qr_code_scanner' : 'link'}</span>
          <span>${online ? 'QR' : 'Connect'}</span>
        </button>
      </div>
      <div class="hero-meta-row">
        <div class="hero-screens">
          <strong>${count} ${count === 1 ? 'Screen' : 'Screens'}</strong>
          ${chips || `<span class="mono-dim">${wsOk ? 'WS 60fps' : httpOk ? 'REST only' : 'Offline'}</span>`}
        </div>
        <div class="hero-coords" id="home-coords"></div>
      </div>
    `;

    hero.querySelector('#hero-connect-btn')?.addEventListener('click', () => this.navigate('connect'));
    this.renderTelemetry();
  }

  renderTelemetry() {
    const el = this.querySelector('#home-coords');
    if (!el) return;
    const cam = this.rig.state.camera;
    const p = PLANETS[this.rig.state.planet || 'earth'] || PLANETS.earth;
    const [lng, lat] = cam.center || [0, 0];
    const km = zoomToRangeKm(cam.zoom ?? 2.35, lat, p.radiusKm);
    const altText = km < 20 ? `${km.toFixed(1)} km` : `${Math.round(km).toLocaleString()} km`;
    el.textContent = `${lat.toFixed(2)}°, ${lng.toFixed(2)}° · ${altText}`;
  }
}

customElements.define('lg-home-view', LgHomeView);
