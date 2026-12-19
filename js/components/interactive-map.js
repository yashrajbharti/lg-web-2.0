import { searchPlaces, QUICK_DESTINATIONS } from '../../data/places.js';

function esc(s) {
  return String(s || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

export class InteractiveMap extends HTMLElement {
  init({ rig, toast }) {
    this.rig = rig;
    this.toast = toast;
    this.map = null;
    this._syncingRemote = false;
    this._pitch3D = true;

    this.render();
    this._initLeaflet();

    rig.on('camera', (cam) => this._syncFromRig(cam));
    rig.on('state', () => this._syncOrbitBtn());
  }

  render() {
    this.innerHTML = `
      <div class="map-shell">
        <div id="leaflet-map"></div>

        <div class="map-overlay-bar">
          <div class="map-search-box">
            <span class="material-symbols-outlined" style="font-size:20px; color:var(--md-sys-color-on-surface-variant);">search</span>
            <input type="search" id="map-search-input" placeholder="Search places or coords to fly rig…" autocomplete="off" />
          </div>
        </div>
        <div class="map-search-results" id="map-search-results"></div>

        <div class="map-coords-chip" id="map-coords-chip">18.464°, 73.868°</div>

        <div class="map-fab-col">
          <button type="button" class="map-fab" id="btn-map-orbit" title="360° Orbit current map view">
            <span class="material-symbols-outlined">360</span>
          </button>
          <button type="button" class="map-fab active" id="btn-map-3d" title="Toggle 3D / 2D tilt on rig">3D</button>
          <button type="button" class="map-fab" id="btn-map-reset" title="Reset rig view">
            <span class="material-symbols-outlined">public</span>
          </button>
        </div>
      </div>
    `;

    this._bindSearch();
    this._bindFabs();
  }

  _initLeaflet() {
    const L = window.L;
    const container = this.querySelector('#leaflet-map');
    if (!L || !container) return;

    const cam = this.rig.state.camera;
    const startLat = cam?.center?.[1] ?? 18.4637;
    const startLng = cam?.center?.[0] ?? 73.8683;
    const startZoom = Math.max(2, Math.min(18, Math.round(cam?.zoom ?? 4)));

    const map = L.map(container, {
      center: [startLat, startLng],
      zoom: startZoom,
      zoomControl: false,
      attributionControl: false,
    });
    this.map = map;

    // 100% free, zero-API-key OpenStreetMap tiles (matching yashrajbharti/lg-web!)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
    }).addTo(map);

    // Highlight key LG Hubs (including VIT Pune!) + La Palma Volcano polygon right on the map
    const laPalmaPoly = L.polygon(
      [
        [28.615, -17.866],
        [28.617, -17.882],
        [28.615, -17.905],
        [28.607, -17.921],
        [28.596, -17.919],
        [28.601, -17.896],
        [28.606, -17.875],
      ],
      { color: '#ea4335', fillColor: '#ff6b00', fillOpacity: 0.28, weight: 2 }
    ).addTo(map);
    laPalmaPoly.on('click', () => {
      this.rig.flyTo({ lat: 28.613, lng: -17.868, zoom: 12.2, tilt: 58, bearing: 24, planet: 'earth' });
      this.toast('Flying rig → La Palma Volcano');
    });

    QUICK_DESTINATIONS.earth.forEach((d) => {
      const dot = L.circleMarker([d.lat, d.lng], {
        radius: d.id === 'vit-pune' ? 8 : 6,
        color: '#ffffff',
        weight: 2,
        fillColor: d.id === 'vit-pune' ? '#34a853' : '#4285f4',
        fillOpacity: 0.92,
      }).addTo(map);
      dot.bindTooltip(d.name, { direction: 'top', offset: [0, -6] });
      dot.on('click', () => {
        this.rig.flyTo(d);
        this.toast(`Flying rig → ${d.name}`);
      });
    });

    // Live pan & zoom on Leaflet -> 60 FPS sync straight to the 3-Chrome-tab rig!
    const pushMapToRig = () => {
      if (this._syncingRemote) return;
      const c = map.getCenter();
      const z = map.getZoom();
      this._updateCoordsChip(c.lat, c.lng);
      this.rig.streamCamera({
        center: [c.lng, c.lat],
        zoom: Math.max(1.2, Math.min(18, z)),
        pitch: this._pitch3D ? Math.max(20, this.rig.state.camera.pitch || 54) : 0,
      });
    };

    map.on('drag', pushMapToRig);
    map.on('zoomend', pushMapToRig);
    map.on('click', (e) => {
      this._updateCoordsChip(e.latlng.lat, e.latlng.lng);
      this.rig.flyTo({
        lat: e.latlng.lat,
        lng: e.latlng.lng,
        zoom: Math.max(map.getZoom(), 11),
        tilt: this._pitch3D ? 56 : 0,
      });
    });

    // Prevent horizontal swipe scroll-snap while dragging Leaflet map!
    container.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });
    container.addEventListener('pointerdown', (e) => e.stopPropagation());
  }

  invalidateSize() {
    if (this.map) {
      setTimeout(() => this.map.invalidateSize(), 60);
    }
  }

  _syncFromRig(cam) {
    if (!cam?.center) return;
    const [lng, lat] = cam.center;
    this._updateCoordsChip(lat, lng);
    if (!this.map) return;
    const cur = this.map.getCenter();
    if (Math.hypot(cur.lat - lat, cur.lng - lng) < 0.005) return;
    this._syncingRemote = true;
    this.map.setView([lat, lng], Math.max(2, Math.min(18, Math.round(cam.zoom || 4))), { animate: false });
    this._syncingRemote = false;
  }

  _updateCoordsChip(lat, lng) {
    const el = this.querySelector('#map-coords-chip');
    if (el) el.textContent = `${lat.toFixed(3)}°, ${lng.toFixed(3)}°`;
  }

  _syncOrbitBtn() {
    const btn = this.querySelector('#btn-map-orbit');
    btn?.classList.toggle('active', Boolean(this.rig.state.rigOrbit?.active));
  }

  _bindSearch() {
    const input = this.querySelector('#map-search-input');
    const results = this.querySelector('#map-search-results');

    const renderList = (q) => {
      const items = searchPlaces(q, this.rig.state.planet || 'earth');
      results._items = items;
      results.innerHTML = items
        .map(
          (p, i) => `
          <button type="button" class="map-sr-item" data-idx="${i}">
            <span><strong>${esc(p.name)}</strong><small>${esc(p.sub || p.planet)}</small></span>
            <span style="font-size:11px; color:var(--md-sys-color-primary);">${(p.planet || 'earth').toUpperCase()}</span>
          </button>`
        )
        .join('');
      results.classList.add('open');
    };

    input?.addEventListener('focus', () => renderList(input.value));
    input?.addEventListener('input', () => renderList(input.value));

    results?.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-idx]');
      if (!btn) return;
      const item = results._items?.[Number(btn.dataset.idx)];
      if (!item) return;
      results.classList.remove('open');
      input.value = item.name;
      input.blur();
      if (this.map && item.planet === 'earth') {
        this._syncingRemote = true;
        this.map.setView([item.lat, item.lng], Math.min(16, Math.round(item.zoom || 12)));
        this._syncingRemote = false;
      }
      try {
        await this.rig.flyTo(item);
        this.toast(`Flying rig → ${item.name}`);
      } catch (err) {
        this.toast(err.message || 'Connect to rig first');
      }
    });

    document.addEventListener('pointerdown', (e) => {
      if (!this.contains(e.target)) results?.classList.remove('open');
    });
  }

  _bindFabs() {
    this.querySelector('#btn-map-orbit')?.addEventListener('click', async () => {
      try {
        if (this.rig.state.rigOrbit?.active) {
          await this.rig.stopOrbit();
          this.toast('Stopped 360° Orbit');
        } else {
          const c = this.map?.getCenter();
          await this.rig.startOrbit({
            label: 'Map 360° Orbit',
            lookAt: c ? { center: [c.lng, c.lat], zoom: Math.max(11, this.map.getZoom()), pitch: 60, bearing: 0 } : null,
          });
          this.toast('Started 360° Orbit');
        }
      } catch (err) {
        this.toast(err.message || 'Connect to rig first');
      }
    });

    const btn3d = this.querySelector('#btn-map-3d');
    btn3d?.addEventListener('click', () => {
      this._pitch3D = !this._pitch3D;
      btn3d.textContent = this._pitch3D ? '3D' : '2D';
      btn3d.classList.toggle('active', this._pitch3D);
      this.rig.streamCamera({ pitch: this._pitch3D ? 56 : 0 });
    });

    this.querySelector('#btn-map-reset')?.addEventListener('click', () => {
      this.rig.resetView();
      this.toast('Reset rig camera');
    });
  }
}

customElements.define('interactive-map', InteractiveMap);
