// Custom crisp flame/volcano SVG marker icon (matching original lg-web wildfire marker look)
const FLAME_ICON_SVG = `
<svg viewBox="0 0 36 36" width="34" height="34" xmlns="http://www.w3.org/2000/svg">
  <circle cx="18" cy="18" r="15" fill="rgba(234,67,53,0.22)" />
  <path fill="#EA4335" d="M18.2 4.5C14.5 9.2 10 13.4 10 19.6c0 4.8 3.6 8.9 8.2 8.9s8.2-4.1 8.2-8.9c0-2.5-.9-4.7-2.2-6.6-.3 1.7-1.4 3-2.6 3.5.7-3.6-.8-8.5-3.4-12z"/>
  <path fill="#FBBC05" d="M18.1 13.6c-1.8 2.4-3.7 4.4-3.7 7.4 0 2.4 1.7 4.4 3.8 4.4s3.8-2 3.8-4.4c0-2.9-1.9-5-3.9-7.4z"/>
  <circle cx="18.1" cy="21.7" r="2.2" fill="#FFF3C4"/>
</svg>`;

const LA_PALMA_CENTER = [28.609, -17.882];
const LA_PALMA_ZOOM = 13;

export class InteractiveMap extends HTMLElement {
  init({ rig, toast }) {
    this.rig = rig;
    this.toast = toast;
    this.map = null;
    this._kmlLayerGroup = null;

    this.render();
    this._initLeaflet();

    // One-way control: this controller map drives LG Earth (LG Earth never moves this map back)
    rig.on('state', () => {
      this._syncOrbitBtn();
      this._renderRigKmlOverlays();
    });
  }

  render() {
    this.innerHTML = `
      <div class="map-shell">
        <div id="leaflet-map"></div>

        <!-- Clean full-bleed map with ONLY the 360° Orbit FAB -->
        <div class="map-fab-col">
          <button type="button" class="map-fab" id="btn-map-orbit" aria-label="360° Orbit current map view" title="360° Orbit current view">
            <span class="material-symbols-outlined">360</span>
          </button>
        </div>
      </div>
    `;

    this.querySelector('#btn-map-orbit')?.addEventListener('click', async () => {
      try {
        if (this.rig.state.rigOrbit?.active) {
          await this.rig.stopOrbit();
          this.toast('Stopped 360° Orbit');
        } else {
          const c = this.map?.getCenter();
          await this.rig.startOrbit({
            planet: 'earth',
            label: 'Map 360° Orbit',
            lookAt: c
              ? { center: [c.lng, c.lat], zoom: Math.max(12, this.map.getZoom()), pitch: 60, bearing: 0 }
              : null,
          });
          this.toast('Started 360° Orbit');
        }
      } catch (err) {
        this.toast(err.message || 'Connect to rig first');
      }
    });
  }

  _initLeaflet() {
    const L = window.L;
    const container = this.querySelector('#leaflet-map');
    if (!L || !container) return;

    const map = L.map(container, {
      center: LA_PALMA_CENTER,
      zoom: LA_PALMA_ZOOM,
      zoomSnap: 0.1,
      zoomDelta: 0.5,
      wheelPxPerZoomLevel: 90,
      zoomControl: false,
      attributionControl: false,
    });
    this.map = map;

    // 100% free, zero-API-key OpenStreetMap tiles
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
    }).addTo(map);

    // La Palma Tajogaite Volcano KML overlays (polygon + flame vent + observatory + track)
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
      this.rig.flyTo({ lat: 28.613, lng: -17.878, zoom: 13.0, tilt: 58, bearing: 24, planet: 'earth' });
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
      this.rig.flyTo({ lat: 28.613, lng: -17.8665, zoom: 14.4, tilt: 62, bearing: 32, planet: 'earth' });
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

    this._kmlLayerGroup = L.layerGroup().addTo(map);
    this._renderRigKmlOverlays();

    // One-way live 60 FPS pan, inertia, pinch/wheel zoom & tap-to-fly -> LG Earth
    const pushMapToRig = (immediate = false) => {
      if (this._resizing) return;
      const c = map.getCenter();
      const z = map.getZoom();
      this.rig.streamCamera(
        {
          center: [c.lng, c.lat],
          zoom: Math.max(1.2, Math.min(18, z)),
          pitch: Math.max(40, this.rig.state.camera.pitch || 56),
        },
        { immediate }
      );
    };

    map.on('move', () => pushMapToRig(false));
    map.on('zoom', () => pushMapToRig(false));
    map.on('moveend', () => pushMapToRig(true));
    map.on('zoomend', () => pushMapToRig(true));
    map.on('click', (e) => {
      const targetZoom = Math.max(map.getZoom(), 12);
      this.rig.flyTo({
        lat: e.latlng.lat,
        lng: e.latlng.lng,
        zoom: targetZoom,
        tilt: 56,
        planet: 'earth',
      });
    });

    // Prevent horizontal swipe scroll-snap while dragging Leaflet map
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
      setTimeout(() => {
        this._resizing = true;
        this.map.invalidateSize({ pan: false });
        this._resizing = false;
      }, 60);
    }
  }

  _syncOrbitBtn() {
    const btn = this.querySelector('#btn-map-orbit');
    btn?.classList.toggle('active', Boolean(this.rig.state.rigOrbit?.active));
  }
}

customElements.define('interactive-map', InteractiveMap);
