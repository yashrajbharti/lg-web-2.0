import { searchPlaces } from '../../data/places.js';

function esc(s) {
  return String(s || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

// Custom crisp flame/volcano SVG marker icon (matching original lg-web wildfire marker look!)
const FLAME_ICON_SVG = `
<svg viewBox="0 0 36 36" width="34" height="34" xmlns="http://www.w3.org/2000/svg">
  <circle cx="18" cy="18" r="15" fill="rgba(234,67,53,0.22)" />
  <path fill="#EA4335" d="M18.2 4.5C14.5 9.2 10 13.4 10 19.6c0 4.8 3.6 8.9 8.2 8.9s8.2-4.1 8.2-8.9c0-2.5-.9-4.7-2.2-6.6-.3 1.7-1.4 3-2.6 3.5.7-3.6-.8-8.5-3.4-12z"/>
  <path fill="#FBBC05" d="M18.1 13.6c-1.8 2.4-3.7 4.4-3.7 7.4 0 2.4 1.7 4.4 3.8 4.4s3.8-2 3.8-4.4c0-2.9-1.9-5-3.9-7.4z"/>
  <circle cx="18.1" cy="21.7" r="2.2" fill="#FFF3C4"/>
</svg>`;

const LA_PALMA_CENTER = [28.613, -17.878];
const LA_PALMA_ZOOM = 12;

export class InteractiveMap extends HTMLElement {
  init({ rig, toast }) {
    this.rig = rig;
    this.toast = toast;
    this.map = null;
    this._kmlLayerGroup = null;
    this._syncingRemote = false;
    this._pitch3D = true;

    this.render();
    this._initLeaflet();

    rig.on('camera', (cam) => this._syncFromRig(cam));
    rig.on('state', () => {
      this._syncOrbitBtn();
      this._renderRigKmlOverlays();
    });
  }

  render() {
    this.innerHTML = `
      <div class="map-shell">
        <div id="leaflet-map"></div>

        <div class="map-overlay-bar">
          <div class="map-search-box">
            <span class="material-symbols-outlined" style="font-size:20px; color:var(--md-sys-color-on-surface-variant);">search</span>
            <input type="search" id="map-search-input" placeholder="Search places or coords…" autocomplete="off" />
          </div>
        </div>
        <div class="map-search-results" id="map-search-results"></div>

        <div class="map-coords-chip" id="map-coords-chip">28.613°, -17.878°</div>

        <div class="map-fab-col">
          <button type="button" class="map-fab" id="btn-map-orbit" title="360° Orbit current map view">
            <span class="material-symbols-outlined">360</span>
          </button>
          <button type="button" class="map-fab active" id="btn-map-3d" title="Toggle 3D / 2D tilt on rig">3D</button>
          <button type="button" class="map-fab" id="btn-map-lapalma" title="Center on La Palma Volcano">
            <span class="material-symbols-outlined">volcano</span>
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

    // Default zoomed straight into La Palma Volcano (matching original lg-web showcase)
    const map = L.map(container, {
      center: LA_PALMA_CENTER,
      zoom: LA_PALMA_ZOOM,
      zoomControl: false,
      attributionControl: false,
    });
    this.map = map;

    // 100% free, zero-API-key OpenStreetMap tiles (matching yashrajbharti/lg-web!)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
    }).addTo(map);

    // Built-in La Palma Tajogaite Volcano KML overlays (polygon + flame vent + observatory + track)
    const lavaPoly = L.polygon(
      [
        [28.615, -17.866],
        [28.617, -17.882],
        [28.615, -17.905],
        [28.607, -17.921],
        [28.596, -17.919],
        [28.601, -17.896],
        [28.606, -17.875],
        [28.61, -17.863],
      ],
      { color: '#ff0000', fillColor: '#ff6b00', fillOpacity: 0.3, weight: 2.2, opacity: 0.85 }
    ).addTo(map);
    lavaPoly.bindTooltip('Lava Flow Footprint (Cumbre Vieja)', { sticky: true });
    lavaPoly.on('click', () => {
      this.rig.flyTo({ lat: 28.613, lng: -17.878, zoom: 12.6, tilt: 58, bearing: 24, planet: 'earth' });
      this.toast('Flying rig → La Palma Lava Flow');
    });

    const trackLine = L.polyline(
      [
        [28.7606, -17.8851],
        [28.71, -17.878],
        [28.655, -17.871],
        [28.613, -17.8665],
        [28.603, -17.918],
      ],
      { color: '#1a73e8', weight: 3, opacity: 0.85, dashArray: '6 6' }
    ).addTo(map);
    trackLine.bindTooltip('Cumbre Vieja Monitoring Track', { sticky: true });

    const flameIcon = L.divIcon({
      html: FLAME_ICON_SVG,
      className: '',
      iconSize: [34, 34],
      iconAnchor: [17, 28],
    });
    const ventMarker = L.marker([28.613, -17.8665], { icon: flameIcon }).addTo(map);
    ventMarker.bindTooltip('Tajogaite Main Vent (1,120 m)', { direction: 'top', offset: [0, -24] });
    ventMarker.on('click', () => {
      this.rig.flyTo({ lat: 28.613, lng: -17.8665, zoom: 14.2, tilt: 62, bearing: 32, planet: 'earth' });
      this.toast('Flying rig → Tajogaite Main Vent');
    });

    const obsMarker = L.circleMarker([28.7606, -17.8851], {
      radius: 7,
      color: '#ffffff',
      weight: 2,
      fillColor: '#4285f4',
      fillOpacity: 0.95,
    }).addTo(map);
    obsMarker.bindTooltip('Roque de los Muchachos Observatory (2,396 m)', { direction: 'top', offset: [0, -8] });
    obsMarker.on('click', () => {
      this.rig.flyTo({ lat: 28.7606, lng: -17.8851, zoom: 13.6, tilt: 56, bearing: -20, planet: 'earth' });
      this.toast('Flying rig → Roque de los Muchachos');
    });

    // Dynamic layer group mirroring any active KMLs loaded on the rig
    this._kmlLayerGroup = L.layerGroup().addTo(map);
    this._renderRigKmlOverlays();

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

  _renderRigKmlOverlays() {
    const L = window.L;
    if (!L || !this._kmlLayerGroup) return;
    this._kmlLayerGroup.clearLayers();
    const docs = (this.rig.state.kmlDocs || []).filter((d) => d.visible !== false);
    for (const doc of docs) {
      if (!doc.geojson?.features?.length) continue;
      L.geoJSON(doc.geojson, {
        style: () => ({ color: '#ff0000', fillColor: '#ff6b00', fillOpacity: 0.25, weight: 2.5 }),
        pointToLayer: (feat, latlng) =>
          L.circleMarker(latlng, {
            radius: 6,
            color: '#ffffff',
            weight: 2,
            fillColor: '#4285f4',
            fillOpacity: 0.92,
          }),
        onEachFeature: (feat, layer) => {
          const name = feat.properties?.name;
          if (name) layer.bindTooltip(name, { direction: 'top' });
        },
      }).addTo(this._kmlLayerGroup);
    }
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
    // Only auto-recenter the La Palma map if the rig zoomed into a real city/landmark (zoom >= 5)
    if (!this.map || (cam.zoom ?? 0) < 5) return;
    const cur = this.map.getCenter();
    if (Math.hypot(cur.lat - lat, cur.lng - lng) < 0.005) return;
    this._syncingRemote = true;
    this.map.setView([lat, lng], Math.max(2, Math.min(18, Math.round(cam.zoom || 12))), { animate: false });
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

    this.querySelector('#btn-map-lapalma')?.addEventListener('click', async () => {
      if (this.map) {
        this._syncingRemote = true;
        this.map.setView(LA_PALMA_CENTER, LA_PALMA_ZOOM);
        this._syncingRemote = false;
      }
      await this.rig.flyTo({ lat: 28.613, lng: -17.878, zoom: 12.2, tilt: 58, bearing: 24, planet: 'earth' });
      this.toast('Centered on La Palma Volcano');
    });
  }
}

customElements.define('interactive-map', InteractiveMap);
