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
    this._syncingRemote = false;
    this._ignoreLocalUntil = 0;
    this._userInteracting = false;
    this._lastLocalPushAt = 0;
    this._inZoomAnim = false;
    this._sentCam = null;
    this._targetCam = null;
    this._smoothRaf = null;
    this._lastSmoothTs = 0;
    this._wheelRaf = null;
    this._wheelTargetZoom = null;
    this._wheelAnchor = null;
    this._lastWheelTs = 0;
    this._drivingWheel = false;
    this._wheelActive = false;

    this.render();
    this._initLeaflet();

    // Passive readback from LG Earth + KML overlay / Orbit state sync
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
          this._stopSmoother();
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
      zoomSnap: 0,
      zoomDelta: 0.75,
      scrollWheelZoom: false,
      zoomControl: false,
      attributionControl: false,
    });
    this.map = map;

    // 100% free, zero-API-key OpenStreetMap tiles
    // With `_move({ pinch: true })`, `updateWhenZooming: true` + `keepBuffer: 8` proactively fetches
    // wider parent tiles while zooming out while keeping current tiles GPU-scaled underneath!
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      updateWhenZooming: true,
      updateInterval: 80,
      keepBuffer: 8,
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
      this._stopSmoother();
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
      this._stopSmoother();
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
      this._stopSmoother();
      this.rig.flyTo({ lat: 28.7606, lng: -17.8851, zoom: 13.6, tilt: 56, bearing: -20, planet: 'earth' });
      this.toast('Flying rig → Roque de los Muchachos');
    });

    this._kmlLayerGroup = L.layerGroup().addTo(map);
    this._renderRigKmlOverlays();

    // One-way silky 60 FPS pan, inertia, wheel/pinch zoom & tap-to-fly -> LG Earth
    const emitToRig = (cam, immediate = false) => {
      this._lastLocalPushAt = performance.now();
      this.rig.streamCamera(
        {
          center: [cam.lng, cam.lat],
          zoom: Math.max(1.2, Math.min(18, cam.zoom)),
          pitch: Math.max(40, this.rig.state.camera.pitch || 56),
        },
        { immediate }
      );
    };

    const tickSmooth = (now) => {
      this._smoothRaf = null;
      if (!this._targetCam || !this._sentCam) return;

      const dt = Math.min(0.05, Math.max(0.004, (now - this._lastSmoothTs) / 1000));
      this._lastSmoothTs = now;

      // Fast pan tracking; velvety ease-out damping matching Leaflet's 250ms CSS zoomanim curve
      const panAlpha = 1 - Math.exp(-(this._inZoomAnim ? 14 : 28) * dt);
      const zoomAlpha = 1 - Math.exp(-(this._inZoomAnim ? 14 : 18) * dt);

      this._sentCam.lng += (this._targetCam.lng - this._sentCam.lng) * panAlpha;
      this._sentCam.lat += (this._targetCam.lat - this._sentCam.lat) * panAlpha;
      this._sentCam.zoom += (this._targetCam.zoom - this._sentCam.zoom) * zoomAlpha;

      const dPos = Math.hypot(
        this._targetCam.lat - this._sentCam.lat,
        this._targetCam.lng - this._sentCam.lng
      );
      const dZoom = Math.abs(this._targetCam.zoom - this._sentCam.zoom);

      if (!this._inZoomAnim && dPos < 0.000015 && dZoom < 0.002) {
        this._sentCam = { ...this._targetCam };
        emitToRig(this._sentCam, true);
        return;
      }

      emitToRig(this._sentCam, false);
      this._smoothRaf = requestAnimationFrame(tickSmooth);
    };

    const scheduleSmoothTarget = (lng, lat, zoom) => {
      if (this._resizing || this._syncingRemote || performance.now() < this._ignoreLocalUntil) return;
      const curCenter = map.getCenter();
      const curZoom = map.getZoom();
      if (!this._sentCam) {
        this._sentCam = { lng: curCenter.lng, lat: curCenter.lat, zoom: curZoom };
      }
      this._targetCam = { lng, lat, zoom };
      if (!this._smoothRaf) {
        this._lastSmoothTs = performance.now();
        this._smoothRaf = requestAnimationFrame(tickSmooth);
      }
    };

    // Fast, native-feeling 60 FPS trackpad pinch + two-finger scroll + mouse wheel zoom
    // Uses Leaflet's TouchZoom pipeline (`_moveStart` -> `_move({ pinch: true })` -> `_moveEnd`)
    // so loaded tiles GPU-scale continuously with ZERO tile pruning and ZERO black flash!
    const finishWheelGesture = () => {
      if (this._wheelActive) {
        this._wheelActive = false;
        this._drivingWheel = true;
        if (typeof map._moveEnd === 'function') {
          map._moveEnd(true);
        }
        this._drivingWheel = false;
      }
      this._wheelTargetZoom = null;
      this._wheelAnchor = null;
      this._userInteracting = false;
    };

    const tickWheelZoom = (now) => {
      this._wheelRaf = null;
      if (this._wheelTargetZoom === null) {
        finishWheelGesture();
        return;
      }

      const dt = Math.min(0.05, Math.max(0.004, (now - this._lastWheelTs) / 1000));
      this._lastWheelTs = now;

      const curZoom = map.getZoom();
      const diff = this._wheelTargetZoom - curZoom;
      const alpha = 1 - Math.exp(-22 * dt);
      const done = Math.abs(diff) < 0.004;
      const nextZoom = done ? this._wheelTargetZoom : curZoom + diff * alpha;

      this._drivingWheel = true;
      if (typeof map._move === 'function' && typeof map._moveStart === 'function') {
        if (!this._wheelActive) {
          this._wheelActive = true;
          map._moveStart(true, false);
        }
        let nextCenter = map.getCenter();
        if (this._wheelAnchor) {
          const scale = map.getZoomScale(nextZoom, curZoom);
          const viewHalf = map.getSize().divideBy(2);
          const anchorOffset = this._wheelAnchor.subtract(viewHalf).multiplyBy(1 - 1 / scale);
          nextCenter = map.containerPointToLatLng(viewHalf.add(anchorOffset));
        }
        map._move(nextCenter, nextZoom, { pinch: true, round: false });
      } else if (this._wheelAnchor) {
        map.setZoomAround(this._wheelAnchor, nextZoom, { animate: false });
      } else {
        map.setZoom(nextZoom, { animate: false });
      }
      this._drivingWheel = false;

      const c = map.getCenter();
      this._sentCam = { lng: c.lng, lat: c.lat, zoom: nextZoom };
      emitToRig(this._sentCam, done);

      if (done) {
        finishWheelGesture();
        return;
      }
      this._wheelRaf = requestAnimationFrame(tickWheelZoom);
    };

    container.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (this._resizing) return;

        // Cancel any conflicting smoother / zoomanim cleanly
        if (this._smoothRaf) {
          cancelAnimationFrame(this._smoothRaf);
          this._smoothRaf = null;
        }
        this._inZoomAnim = false;
        this._userInteracting = true;

        let dy = e.deltaY;
        if (e.deltaMode === 1) dy *= 20;
        else if (e.deltaMode === 2) dy *= 300;
        if (!Number.isFinite(dy) || dy === 0) return;

        let dZoom;
        if (e.ctrlKey) {
          // Trackpad pinch-to-zoom (macOS/Chrome ctrl+wheel): crisp 1:1 feel
          dZoom = Math.max(-1.0, Math.min(1.0, -dy * 0.015));
        } else if (e.deltaMode === 0 && Math.abs(dy) < 80) {
          // Smooth two-finger trackpad scroll
          dZoom = Math.max(-0.9, Math.min(0.9, -dy * 0.0085));
        } else {
          // Discrete mouse wheel notch (~0.75 zoom per click)
          dZoom = Math.sign(-dy) * Math.min(1.0, Math.max(0.6, Math.abs(dy) * 0.0065));
        }

        const rect = container.getBoundingClientRect();
        this._wheelAnchor = L.point(e.clientX - rect.left, e.clientY - rect.top);

        const baseZoom = this._wheelTargetZoom ?? map.getZoom();
        this._wheelTargetZoom = Math.max(2, Math.min(18, baseZoom + dZoom));

        if (!this._wheelRaf) {
          this._lastWheelTs = performance.now();
          this._wheelRaf = requestAnimationFrame(tickWheelZoom);
        }
      },
      { passive: false }
    );

    map.on('movestart zoomstart dragstart', () => {
      if (this._drivingWheel) return;
      if (!this._resizing && !this._syncingRemote && performance.now() >= this._ignoreLocalUntil) {
        this._userInteracting = true;
      }
    });

    // Double-click / programmatic Leaflet zoomanim: interpolate at 60 FPS
    map.on('zoomanim', (e) => {
      if (
        this._drivingWheel ||
        this._resizing ||
        this._syncingRemote ||
        performance.now() < this._ignoreLocalUntil ||
        !e?.center
      ) {
        return;
      }
      this._inZoomAnim = true;
      scheduleSmoothTarget(e.center.lng, e.center.lat, e.zoom);
    });

    map.on('move', () => {
      if (
        this._drivingWheel ||
        this._resizing ||
        this._syncingRemote ||
        this._inZoomAnim ||
        performance.now() < this._ignoreLocalUntil
      ) {
        return;
      }
      const c = map.getCenter();
      this._sentCam = { lng: c.lng, lat: c.lat, zoom: map.getZoom() };
      emitToRig(this._sentCam, false);
    });

    map.on('zoom', () => {
      if (
        this._drivingWheel ||
        this._resizing ||
        this._syncingRemote ||
        this._inZoomAnim ||
        performance.now() < this._ignoreLocalUntil
      ) {
        return;
      }
      const c = map.getCenter();
      this._sentCam = { lng: c.lng, lat: c.lat, zoom: map.getZoom() };
      emitToRig(this._sentCam, false);
    });

    map.on('zoomend', () => {
      if (this._drivingWheel) return;
      this._inZoomAnim = false;
      this._userInteracting = false;
      if (this._resizing || this._syncingRemote || performance.now() < this._ignoreLocalUntil) return;
      const c = map.getCenter();
      this._sentCam = { lng: c.lng, lat: c.lat, zoom: map.getZoom() };
      emitToRig(this._sentCam, true);
    });

    map.on('moveend', () => {
      if (this._drivingWheel) return;
      this._userInteracting = false;
      if (this._resizing || this._syncingRemote || this._inZoomAnim || performance.now() < this._ignoreLocalUntil) {
        return;
      }
      const c = map.getCenter();
      this._sentCam = { lng: c.lng, lat: c.lat, zoom: map.getZoom() };
      emitToRig(this._sentCam, true);
    });

    map.on('click', (e) => {
      this._stopSmoother();
      this._lastLocalPushAt = performance.now();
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

  _stopSmoother() {
    if (this._smoothRaf) {
      cancelAnimationFrame(this._smoothRaf);
      this._smoothRaf = null;
    }
    if (this._wheelRaf) {
      cancelAnimationFrame(this._wheelRaf);
      this._wheelRaf = null;
    }
    if (this._wheelActive && this.map && typeof this.map._moveEnd === 'function') {
      this._wheelActive = false;
      this._drivingWheel = true;
      this.map._moveEnd(true);
      this._drivingWheel = false;
    }
    this._wheelTargetZoom = null;
    this._wheelAnchor = null;
    this._drivingWheel = false;
    this._sentCam = null;
    this._targetCam = null;
    this._inZoomAnim = false;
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

  _syncFromRig(cam) {
    if (!cam?.center || !this.map) return;
    // Never fight the user's active drag, zoomanim, smooth stream, or echo back
    if (
      cam._local ||
      this._userInteracting ||
      this._inZoomAnim ||
      this._smoothRaf ||
      this._wheelRaf ||
      performance.now() - this._lastLocalPushAt < 300
    ) {
      return;
    }
    // Preserve La Palma initial framing during initial connect & passive background Auto-Rotate
    const cur = this.map.getCenter();
    const curZoom = this.map.getZoom();
    if (cam._initial && (cam.zoom ?? 0) < 4) return;
    if (cam.autoRotate && curZoom >= 5) return;

    const [lng, lat] = cam.center;
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

    const targetZoom = Math.max(2, Math.min(18, Number.isFinite(cam.zoom) ? cam.zoom : 13));
    const posDelta = Math.hypot(cur.lat - lat, cur.lng - lng);
    const zoomDelta = Math.abs(curZoom - targetZoom);
    if (posDelta < 0.0002 && zoomDelta < 0.08) return;

    this._syncingRemote = true;
    this._ignoreLocalUntil = performance.now() + 180;
    this.map.setView([lat, lng], targetZoom, { animate: false });
    this._sentCam = { lng, lat, zoom: targetZoom };
    this._syncingRemote = false;
  }

  _syncOrbitBtn() {
    const btn = this.querySelector('#btn-map-orbit');
    btn?.classList.toggle('active', Boolean(this.rig.state.rigOrbit?.active));
  }
}

customElements.define('interactive-map', InteractiveMap);
