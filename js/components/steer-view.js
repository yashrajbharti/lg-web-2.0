import { searchPlaces } from '../../data/places.js';
import { PLANETS } from '../../data/themes.js';
import { zoomToRangeKm } from '../rigClient.js';

const DEG2RAD = Math.PI / 180;

function esc(s) {
  return String(s || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function wrapLng(lng) {
  return ((((lng + 180) % 360) + 360) % 360) - 180;
}

function wrapBearing(b) {
  return ((((b + 180) % 360) + 360) % 360) - 180;
}

export class LgSteerView extends HTMLElement {
  init({ rig, toast }) {
    this.rig = rig;
    this.toast = toast;
    this._unsubs = [];
    this._holdTimer = null;
    this._dragging = false;
    this._pointers = new Map();
    this._lastPinchDist = null;
    this._searchOpen = false;

    this.render();
    this._unsubs.push(
      rig.on('camera', () => this.syncReadouts()),
      rig.on('state', () => this.syncModeUi())
    );
  }

  disconnectedCallback() {
    clearInterval(this._holdTimer);
    this._unsubs?.forEach((fn) => fn());
  }

  render() {
    const planet = this.rig.state.planet || 'earth';
    this.innerHTML = `
      <div class="view-stack">
        <!-- Offline Search Bar -->
        <div class="search-wrap">
          <div class="search-box">
            <span class="ms ms-sm" style="opacity:0.7;">search</span>
            <input
              type="search"
              id="steer-search-input"
              placeholder="Search ${PLANETS[planet]?.label || 'Earth'}, Moon, Mars or coords…"
              autocomplete="off"
            />
            <button type="button" class="icon-btn-sm" id="steer-search-clear" style="display:none;" aria-label="Clear">
              <span class="ms ms-sm">close</span>
            </button>
          </div>
          <div class="search-results" id="steer-search-results"></div>
        </div>

        <!-- Street View Active Banner (shows automatically when rig enters 360° Street View) -->
        <div class="sv-banner" id="steer-sv-banner" style="display:none;">
          <div>
            <div class="sv-banner-title"><span class="ms ms-sm">360</span> 360° Street View Active</div>
            <div class="sv-banner-sub">Drag pad below to look around across all screens</div>
          </div>
          <button type="button" class="m3-pill-btn danger-soft" id="btn-exit-sv">Exit</button>
        </div>

        <!-- 60 FPS Multi-Touch Trackpad -->
        <section class="trackpad-card">
          <div class="trackpad-surface" id="steer-trackpad">
            <div class="trackpad-grid"></div>
            <div class="trackpad-reticle" id="steer-reticle"></div>
            <div class="trackpad-top-hud">
              <span class="tp-badge" id="tp-mode-badge">GLOBE TRACKPAD · 60 FPS</span>
              <span class="tp-coords" id="tp-coords">28.00°, 8.00°</span>
            </div>
            <div class="trackpad-hint" id="tp-hint">
              Drag to pan · Pinch or use + / − to zoom
            </div>
          </div>

          <!-- Ergonomic Zoom + Quick Orientation Row -->
          <div class="steer-btn-row">
            <button type="button" class="m3-chip-btn steer-hold" data-zoom="-1">
              <span class="ms ms-sm">remove</span> Zoom Out
            </button>
            <button type="button" class="m3-chip-btn steer-hold" data-zoom="1">
              <span class="ms ms-sm">add</span> Zoom In
            </button>
            <button type="button" class="m3-chip-btn" id="btn-steer-north" title="Reset North">
              <span class="ms ms-sm" id="steer-compass-icon">explore</span> North
            </button>
            <button type="button" class="m3-chip-btn" id="btn-steer-tilt">3D</button>
          </div>
        </section>

        <!-- Precision 3D Pitch & Heading Sliders -->
        <section class="m3-card">
          <div class="slider-row">
            <div class="section-head">
              <span>3D Tilt (Pitch)</span>
              <strong class="mono-accent" id="val-pitch">20°</strong>
            </div>
            <input type="range" class="m3-range" id="slider-pitch" min="0" max="80" step="1" value="20" />
          </div>

          <div class="slider-row">
            <div class="section-head">
              <span>Heading (Bearing)</span>
              <strong class="mono-accent" id="val-bearing">0°</strong>
            </div>
            <input type="range" class="m3-range" id="slider-bearing" min="-180" max="180" step="1" value="0" />
          </div>

          <div class="steer-footer-row">
            <button type="button" class="m3-chip-btn" id="btn-steer-orbit">
              <span class="ms ms-sm">360</span> <span id="lbl-steer-orbit">360° Orbit</span>
            </button>
            <button type="button" class="m3-chip-btn" id="btn-steer-reset">
              <span class="ms ms-sm">public</span> Reset View
            </button>
          </div>
        </section>
      </div>
    `;

    this._bindSearch();
    this._bindTrackpad();
    this._bindControls();
    this.syncModeUi();
    this.syncReadouts();
  }

  _bindSearch() {
    const input = this.querySelector('#steer-search-input');
    const clearBtn = this.querySelector('#steer-search-clear');
    const resultsEl = this.querySelector('#steer-search-results');

    const renderList = (q) => {
      const items = searchPlaces(q, this.rig.state.planet || 'earth');
      resultsEl._items = items;
      if (!items.length) {
        resultsEl.innerHTML = `<div class="search-empty">No matching place — try city name or coordinates (e.g. 18.46, 73.87)</div>`;
      } else {
        resultsEl.innerHTML = items
          .map(
            (p, idx) => `
          <button type="button" class="search-row" data-sr-idx="${idx}">
            <span class="ms ms-sm">${p.icon || 'place'}</span>
            <span class="sr-text">
              <strong>${esc(p.name)}</strong>
              <small>${esc(p.sub || p.planet)}</small>
            </span>
            <span class="sr-planet">${(p.planet || 'earth').toUpperCase()}</span>
          </button>`
          )
          .join('');
      }
      resultsEl.classList.add('open');
    };

    input?.addEventListener('focus', () => renderList(input.value));
    input?.addEventListener('input', () => {
      clearBtn.style.display = input.value ? 'grid' : 'none';
      renderList(input.value);
    });
    clearBtn?.addEventListener('click', () => {
      input.value = '';
      clearBtn.style.display = 'none';
      resultsEl.classList.remove('open');
    });

    resultsEl?.addEventListener('click', async (e) => {
      const row = e.target.closest('[data-sr-idx]');
      if (!row) return;
      const item = resultsEl._items?.[Number(row.dataset.srIdx)];
      if (!item) return;
      resultsEl.classList.remove('open');
      input.value = item.name;
      clearBtn.style.display = 'grid';
      input.blur();
      try {
        await this.rig.flyTo(item);
        this.toast(`Flying rig → ${item.name}`, 'ok');
      } catch (err) {
        this.toast(err.message || 'FlyTo failed', 'err');
      }
    });

    document.addEventListener('pointerdown', (e) => {
      if (!this.contains(e.target)) resultsEl?.classList.remove('open');
    });
  }

  _bindTrackpad() {
    const pad = this.querySelector('#steer-trackpad');
    const reticle = this.querySelector('#steer-reticle');
    if (!pad) return;

    const getPinchDist = () => {
      const pts = Array.from(this._pointers.values());
      if (pts.length < 2) return null;
      return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    };

    pad.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      pad.setPointerCapture?.(e.pointerId);
      this._pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this._dragging = true;
      pad.classList.add('active');
      if (this._pointers.size === 2) {
        this._lastPinchDist = getPinchDist();
      }
      if (this.rig.state.rigOrbit?.active) {
        this.rig.stopOrbit();
      }
    });

    pad.addEventListener('pointermove', (e) => {
      if (!this._pointers.has(e.pointerId)) return;
      const prev = this._pointers.get(e.pointerId);
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      this._pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      // Visual reticle nudge
      if (reticle) {
        const rect = pad.getBoundingClientRect();
        const rx = clamp(e.clientX - rect.left, 16, rect.width - 16);
        const ry = clamp(e.clientY - rect.top, 16, rect.height - 16);
        reticle.style.left = `${rx}px`;
        reticle.style.top = `${ry}px`;
        reticle.classList.add('visible');
      }

      // Street View 360° Look-Around Mode
      if (this.rig.state.streetView?.active) {
        const sv = this.rig.state.streetView;
        const yaw = wrapBearing((sv.yaw || 0) - dx * 0.32);
        const pitch = clamp((sv.pitch || 0) + dy * 0.28, -80, 80);
        this.rig.streamStreetView({ yaw, pitch, fov: sv.fov || 72 });
        return;
      }

      // 2-Finger Pinch Zoom
      if (this._pointers.size >= 2) {
        const dist = getPinchDist();
        if (this._lastPinchDist && dist) {
          const deltaZoom = (dist - this._lastPinchDist) * 0.014;
          const cam = this.rig.state.camera;
          this.rig.streamCamera({ zoom: clamp((cam.zoom ?? 2.35) + deltaZoom, 1.1, 18.5) });
        }
        this._lastPinchDist = dist;
        return;
      }

      // 1-Finger Bearing-Aware Globe Pan (drag right pulls map right -> camera moves left, natural map feel!)
      const cam = this.rig.state.camera;
      const curZoom = cam.zoom ?? 2.35;
      const curLng = cam.center?.[0] ?? 0;
      const curLat = cam.center?.[1] ?? 0;
      const bRad = ((cam.bearing || 0) * DEG2RAD);

      const degPerPx = 0.62 / Math.pow(2, curZoom - 1.5);
      const moveRight = -dx * degPerPx;
      const moveUp = dy * degPerPx;

      const north = moveUp * Math.cos(bRad) - moveRight * Math.sin(bRad);
      const east = moveUp * Math.sin(bRad) + moveRight * Math.cos(bRad);
      const cosLat = Math.max(0.22, Math.cos(curLat * DEG2RAD));

      this.rig.streamCamera({
        center: [wrapLng(curLng + east / cosLat), clamp(curLat + north, -84.5, 84.5)],
      });
    });

    const endPtr = (e) => {
      this._pointers.delete(e.pointerId);
      if (this._pointers.size < 2) this._lastPinchDist = null;
      if (this._pointers.size === 0) {
        this._dragging = false;
        pad.classList.remove('active');
        reticle?.classList.remove('visible');
      }
    };
    pad.addEventListener('pointerup', endPtr);
    pad.addEventListener('pointercancel', endPtr);
  }

  _bindControls() {
    // Hold-to-zoom buttons (smooth continuous zoom)
    this.querySelectorAll('.steer-hold').forEach((btn) => {
      const dir = Number(btn.dataset.zoom);
      const stepZoom = () => {
        const cur = this.rig.state.camera.zoom ?? 2.35;
        this.rig.streamCamera({ zoom: clamp(cur + dir * 0.14, 1.1, 18.5) });
      };
      const stop = () => {
        clearInterval(this._holdTimer);
        this._holdTimer = null;
      };
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        stepZoom();
        stop();
        this._holdTimer = setInterval(stepZoom, 45);
      });
      btn.addEventListener('pointerup', stop);
      btn.addEventListener('pointerleave', stop);
      btn.addEventListener('pointercancel', stop);
    });

    this.querySelector('#btn-steer-north')?.addEventListener('click', () => {
      this.rig.streamCamera({ bearing: 0 });
    });

    this.querySelector('#btn-steer-tilt')?.addEventListener('click', () => {
      const is3D = (this.rig.state.camera.pitch || 0) > 12;
      this.rig.streamCamera({ pitch: is3D ? 0 : 58 });
    });

    const pitchSlider = this.querySelector('#slider-pitch');
    pitchSlider?.addEventListener('input', () => {
      this.rig.streamCamera({ pitch: Number(pitchSlider.value) });
    });

    const bearingSlider = this.querySelector('#slider-bearing');
    bearingSlider?.addEventListener('input', () => {
      this.rig.streamCamera({ bearing: Number(bearingSlider.value) });
    });

    this.querySelector('#btn-steer-orbit')?.addEventListener('click', async () => {
      if (this.rig.state.rigOrbit?.active) {
        await this.rig.stopOrbit();
        this.toast('Stopped 360° Orbit', 'info');
      } else {
        await this.rig.startOrbit({ label: 'Phone 360° Orbit' });
        this.toast('360° Orbit started', 'ok');
      }
    });

    this.querySelector('#btn-steer-reset')?.addEventListener('click', () => {
      this.rig.resetView();
      this.toast('Camera view reset', 'ok');
    });

    this.querySelector('#btn-exit-sv')?.addEventListener('click', () => {
      this.rig.exitStreetView();
      this.toast('Exited 360° Street View', 'info');
    });
  }

  syncModeUi() {
    const svOn = Boolean(this.rig.state.streetView?.active);
    const svBanner = this.querySelector('#steer-sv-banner');
    const badge = this.querySelector('#tp-mode-badge');
    const hint = this.querySelector('#tp-hint');
    const orbitBtn = this.querySelector('#btn-steer-orbit');
    const orbitLbl = this.querySelector('#lbl-steer-orbit');
    const orbiting = Boolean(this.rig.state.rigOrbit?.active);

    if (svBanner) svBanner.style.display = svOn ? 'flex' : 'none';
    if (badge) badge.textContent = svOn ? '360° STREET VIEW LOOK PAD' : 'GLOBE TRACKPAD · 60 FPS';
    if (hint) hint.textContent = svOn ? 'Drag to look 360° around street' : 'Drag to pan · Pinch or use + / − to zoom';
    orbitBtn?.classList.toggle('active', orbiting);
    if (orbitLbl) orbitLbl.textContent = orbiting ? 'Stop Orbit' : '360° Orbit';
  }

  syncReadouts() {
    const cam = this.rig.state.camera;
    const p = PLANETS[this.rig.state.planet || 'earth'] || PLANETS.earth;
    const [lng, lat] = cam.center || [0, 0];
    const km = zoomToRangeKm(cam.zoom ?? 2.35, lat, p.radiusKm);
    const altText = km < 20 ? `${km.toFixed(1)} km` : `${Math.round(km).toLocaleString()} km`;

    const coordsEl = this.querySelector('#tp-coords');
    if (coordsEl) coordsEl.textContent = `${lat.toFixed(3)}°, ${lng.toFixed(3)}° · ${altText}`;

    const pitch = Math.round(cam.pitch || 0);
    const bearing = Math.round(wrapBearing(cam.bearing || 0));

    const valPitch = this.querySelector('#val-pitch');
    const valBearing = this.querySelector('#val-bearing');
    const pitchSlider = this.querySelector('#slider-pitch');
    const bearingSlider = this.querySelector('#slider-bearing');
    const tiltBtn = this.querySelector('#btn-steer-tilt');
    const compassIcon = this.querySelector('#steer-compass-icon');

    if (valPitch) valPitch.textContent = `${pitch}°`;
    if (valBearing) valBearing.textContent = `${bearing}°`;
    if (pitchSlider && document.activeElement !== pitchSlider) pitchSlider.value = String(pitch);
    if (bearingSlider && document.activeElement !== bearingSlider) bearingSlider.value = String(bearing);
    if (tiltBtn) {
      const is3D = pitch > 12;
      tiltBtn.textContent = is3D ? '3D' : '2D';
      tiltBtn.classList.toggle('active', is3D);
    }
    if (compassIcon) compassIcon.style.transform = `rotate(${-bearing}deg)`;
  }
}

customElements.define('lg-steer-view', LgSteerView);
