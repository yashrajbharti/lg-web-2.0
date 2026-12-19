import {
  PLANETS,
  EARTH_FEEDS,
  PLANETARY_LAYERS,
  getThemesForPlanet,
} from '../../data/themes.js';

function esc(s) {
  return String(s || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export class LgToolsView extends HTMLElement {
  init({ rig, toast }) {
    this.rig = rig;
    this.toast = toast;
    this._unsubs = [];
    this.render();
    this._unsubs.push(rig.on('state', () => this.render()));
  }

  disconnectedCallback() {
    this._unsubs?.forEach((fn) => fn());
  }

  render() {
    const st = this.rig.state;
    const planet = st.planet || 'earth';
    const themes = getThemesForPlanet(planet);
    const layers = planet === 'earth' ? EARTH_FEEDS : PLANETARY_LAYERS[planet] || [];

    this.innerHTML = `
      <div class="view-stack">
        <!-- Rig Geometry & Motion -->
        <section class="m3-card">
          <div class="section-head">
            <span>Panoramic Rig Mode</span>
            <span class="mono-dim">${st.rig.mode.toUpperCase()}</span>
          </div>
          <div class="seg-group cols-2" id="tools-mode-seg">
            <button type="button" class="seg-btn${st.rig.mode !== 'curved' ? ' active' : ''}" data-mode="wall">
              <span class="ms ms-sm">view_week</span> Flat Wall
            </button>
            <button type="button" class="seg-btn${st.rig.mode === 'curved' ? ' active' : ''}" data-mode="curved">
              <span class="ms ms-sm">panorama_horizontal</span> Curved LG
            </button>
          </div>
          <label class="switch-row" style="margin-top:10px;">
            <div>
              <div class="switch-title">Auto-Rotate ${PLANETS[planet]?.label || 'Earth'}</div>
              <div class="switch-sub">Gentle planetary spin at global zoom</div>
            </div>
            <span class="m3-switch">
              <input type="checkbox" id="tools-auto-orbit" ${st.fx?.autoOrbit ? 'checked' : ''} />
              <span class="m3-switch-track"><span class="m3-switch-thumb"></span></span>
            </span>
          </label>
        </section>

        <!-- Map Themes -->
        <section class="m3-card">
          <div class="section-head">
            <span>${PLANETS[planet]?.label || 'Earth'} Map Themes</span>
            <span class="mono-dim">${themes.length} STYLES</span>
          </div>
          <div class="theme-grid" id="tools-theme-grid">
            ${themes
              .map(
                (t) => `
              <button type="button" class="theme-card${st.theme === t.id ? ' active' : ''}" data-theme="${t.id}">
                <span class="theme-swatch" style="background:${t.swatch}">
                  <span class="theme-check"><span class="ms ms-sm">check</span></span>
                </span>
                <span class="theme-text">
                  <strong>${esc(t.label)}</strong>
                  <small>${esc(t.sub)}</small>
                </span>
              </button>`
              )
              .join('')}
          </div>
        </section>

        <!-- Live Feeds / Planetary Surface Layers -->
        <section class="m3-card">
          <div class="section-head">
            <span>${planet === 'earth' ? 'Live Geospatial Feeds' : `${PLANETS[planet]?.label} Surface Layers`}</span>
            <span class="mono-dim">TAP TO TOGGLE</span>
          </div>
          <div class="layer-grid" id="tools-layer-grid">
            ${layers
              .map((l) => {
                const on = Boolean(st.layers?.[l.key]);
                return `
                <button type="button" class="layer-card${on ? ' active' : ''}" data-layer="${l.key}">
                  <span class="layer-badge" style="--badge:${l.color}">
                    <span class="ms ms-sm">${l.icon}</span>
                    <span class="layer-check"><span class="ms">check</span></span>
                  </span>
                  <span class="theme-text">
                    <strong>${esc(l.label)}</strong>
                    <small>${esc(l.sub)}</small>
                  </span>
                </button>`;
              })
              .join('')}
          </div>
        </section>

        <!-- Liquid Galaxy Slave Overlays & Maintenance -->
        <section class="m3-card">
          <div class="section-head">
            <span>LG Overlays &amp; Rig Tools</span>
            <span class="mono-dim">REST API</span>
          </div>
          <div class="tools-btn-grid">
            <button type="button" class="m3-chip-btn" data-tool="show-logo">
              <span class="ms ms-sm">branding_watermark</span> Show Logo (-1)
            </button>
            <button type="button" class="m3-chip-btn" data-tool="clean-logo">
              <span class="ms ms-sm">hide_image</span> Clean Logo
            </button>
            <button type="button" class="m3-chip-btn" data-tool="show-balloon">
              <span class="ms ms-sm">chat_bubble</span> Demo Balloon (+1)
            </button>
            <button type="button" class="m3-chip-btn" data-tool="clean-balloon">
              <span class="ms ms-sm">speaker_notes_off</span> Clean Balloon
            </button>
            <button type="button" class="m3-chip-btn danger-soft" data-tool="clean-all">
              <span class="ms ms-sm">cleaning_services</span> Clean All
            </button>
            <button type="button" class="m3-chip-btn danger-soft" data-tool="relaunch">
              <span class="ms ms-sm">restart_alt</span> Relaunch Rig
            </button>
          </div>
        </section>
      </div>
    `;

    this.querySelector('#tools-mode-seg')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-mode]');
      if (!btn) return;
      this.rig.setRigMode(btn.dataset.mode);
      this.toast(`Rig mode → ${btn.dataset.mode === 'curved' ? 'Curved LG' : 'Flat Wall'}`, 'ok');
    });

    this.querySelector('#tools-auto-orbit')?.addEventListener('change', () => {
      this.rig.toggleAutoOrbit();
    });

    this.querySelector('#tools-theme-grid')?.addEventListener('click', (e) => {
      const card = e.target.closest('[data-theme]');
      if (!card) return;
      this.rig.setTheme(card.dataset.theme);
      this.toast(`Theme → ${card.querySelector('strong')?.textContent}`, 'ok');
    });

    this.querySelector('#tools-layer-grid')?.addEventListener('click', (e) => {
      const card = e.target.closest('[data-layer]');
      if (!card) return;
      this.rig.toggleLayer(card.dataset.layer);
    });

    this.querySelectorAll('[data-tool]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const act = btn.dataset.tool;
        try {
          if (act === 'show-logo') {
            await this.rig.showLogo('Liquid Galaxy — VIT Pune');
            this.toast('Logo displayed on Left Screen (-1)', 'ok');
          } else if (act === 'clean-logo') {
            await this.rig.cleanLogos();
            this.toast('Cleared Left Screen logo', 'info');
          } else if (act === 'show-balloon') {
            await this.rig.showBalloon(
              'LG Web Phone Controller',
              '<b>Status:</b> Live Mobile Control<br/><b>Rig:</b> 3-Screen Synced Panorama<br/><b>Lab:</b> Liquid Galaxy VIT Pune'
            );
            this.toast('Balloon displayed on Right Screen (+1)', 'ok');
          } else if (act === 'clean-balloon') {
            await this.rig.cleanBalloon();
            this.toast('Cleared Right Screen balloon', 'info');
          } else if (act === 'clean-all') {
            await this.rig.cleanAll();
            this.toast('Cleaned KML, Logo & Balloon', 'ok');
          } else if (act === 'relaunch') {
            await this.rig.relaunch();
            this.toast('Rig relaunched & reset', 'ok');
          }
        } catch (err) {
          this.toast(err.message || 'Rig API request failed', 'err');
        }
      });
    });
  }
}

customElements.define('lg-tools-view', LgToolsView);
