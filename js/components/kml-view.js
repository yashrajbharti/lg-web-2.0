import { SAMPLE_KMLS } from '../../data/sampleKmls.js';

function esc(s) {
  return String(s || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export class LgKmlView extends HTMLElement {
  init({ rig, toast }) {
    this.rig = rig;
    this.toast = toast;
    this._unsubs = [];
    this.render();
    this._unsubs.push(rig.on('state', () => this.renderDynamic()));
  }

  disconnectedCallback() {
    this._unsubs?.forEach((fn) => fn());
  }

  render() {
    this.innerHTML = `
      <div class="view-stack">
        <div id="kml-orbit-slot"></div>

        <!-- Phone KML File Upload -->
        <section class="m3-card">
          <div class="section-head">
            <span>Upload KML from Phone</span>
            <span class="mono-dim">POST /send-kml</span>
          </div>
          <label class="upload-zone" for="phone-kml-input">
            <span class="ms" style="font-size:28px; color:var(--m3-primary);">upload_file</span>
            <strong>Tap to Choose .kml File</strong>
            <small>Pushes straight to all connected rig screens</small>
            <input type="file" id="phone-kml-input" accept=".kml,.xml" hidden />
          </label>
        </section>

        <!-- Built-In Quick Sample KMLs -->
        <section class="m3-card">
          <div class="section-head">
            <span>Quick Sample KML Tours</span>
            <span class="mono-dim">${SAMPLE_KMLS.length} READY</span>
          </div>
          <div class="sample-list">
            ${SAMPLE_KMLS.map(
              (s, idx) => `
              <button type="button" class="sample-row" data-sample-idx="${idx}">
                <span class="dest-icon"><span class="ms ms-sm">${s.icon}</span></span>
                <span class="dest-text">
                  <strong>${esc(s.title)}</strong>
                  <small>${esc(s.sub)}</small>
                </span>
                <span class="sr-planet">${s.planet.toUpperCase()}</span>
              </button>`
            ).join('')}
          </div>
        </section>

        <!-- Live Loaded KMLs Synced from Rig -->
        <section class="m3-card">
          <div class="section-head">
            <span>Active KMLs on Rig</span>
            <button type="button" class="text-link-btn danger-text" id="btn-kml-clear-all">Clear All</button>
          </div>
          <div id="kml-loaded-list"></div>
        </section>
      </div>
    `;

    this.querySelector('#phone-kml-input')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      try {
        const text = await file.text();
        await this.rig.sendKml(text, file.name);
        this.toast(`Sent "${file.name}" to rig`, 'ok');
      } catch (err) {
        this.toast(err.message || 'Failed to upload KML', 'err');
      }
    });

    this.querySelectorAll('[data-sample-idx]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const s = SAMPLE_KMLS[Number(btn.dataset.sampleIdx)];
        if (!s) return;
        try {
          if (s.planet && s.planet !== this.rig.state.planet) {
            await this.rig.setPlanet(s.planet);
          }
          await this.rig.sendKml(s.kml, s.fileName);
          this.toast(`Sent "${s.title}" to all screens`, 'ok');
        } catch (err) {
          this.toast(err.message || 'Failed to send KML', 'err');
        }
      });
    });

    this.querySelector('#btn-kml-clear-all')?.addEventListener('click', async () => {
      try {
        await this.rig.cleanKml();
        this.toast('Cleared all KML overlays', 'ok');
      } catch (err) {
        this.toast(err.message || 'Clean failed', 'err');
      }
    });

    this.renderDynamic();
  }

  renderDynamic() {
    this._renderOrbitBar();
    this._renderLoadedList();
  }

  _renderOrbitBar() {
    const slot = this.querySelector('#kml-orbit-slot');
    if (!slot) return;
    const orbit = this.rig.state.rigOrbit;
    if (!orbit?.active) {
      slot.innerHTML = '';
      return;
    }
    const speed = Number(orbit.speedDegPerSec) || 14;
    const speeds = [
      { label: '0.5×', val: 7 },
      { label: '1×', val: 14 },
      { label: '2×', val: 26 },
    ];
    slot.innerHTML = `
      <div class="orbit-card">
        <div class="orbit-head">
          <span class="ms orbit-spin">autorenew</span>
          <div style="min-width:0;">
            <div class="orbit-sub">360° ORBIT ACTIVE ON RIG</div>
            <div class="orbit-title">${esc(orbit.label || 'Current View')}</div>
          </div>
        </div>
        <div class="orbit-controls">
          <div class="speed-pills">
            ${speeds
              .map(
                (s) =>
                  `<button type="button" class="speed-btn${Math.abs(speed - s.val) <= 2 ? ' active' : ''}" data-speed="${s.val}">${s.label}</button>`
              )
              .join('')}
          </div>
          <button type="button" class="m3-chip-btn danger-soft" id="btn-kml-stop-orbit">
            <span class="ms ms-sm">stop_circle</span> Stop
          </button>
        </div>
      </div>
    `;
    slot.querySelectorAll('[data-speed]').forEach((b) => {
      b.addEventListener('click', () => this.rig.setOrbitSpeed(Number(b.dataset.speed)));
    });
    slot.querySelector('#btn-kml-stop-orbit')?.addEventListener('click', () => {
      this.rig.stopOrbit();
      this.toast('Stopped 360° Orbit', 'info');
    });
  }

  _renderLoadedList() {
    const el = this.querySelector('#kml-loaded-list');
    if (!el) return;
    const docs = this.rig.state.kmlDocs || [];
    if (!docs.length) {
      el.innerHTML = `<div class="empty-note">No KML loaded on rig yet. Upload a file or tap a sample tour above.</div>`;
      return;
    }

    const activeOrbitId = this.rig.state.rigOrbit?.active ? this.rig.state.rigOrbit.sourceId : null;
    el.innerHTML = docs
      .map((doc) => {
        const isDocOrbit = activeOrbitId === doc.id;
        return `
        <div class="kml-card" data-doc-id="${esc(doc.id)}">
          <div class="kml-head">
            <div style="min-width:0;">
              <div class="kml-name">${esc(doc.name)}</div>
              <div class="kml-meta">${doc.geojson?.features?.length || doc.placemarks?.length || 0} features</div>
            </div>
            <button type="button" class="icon-btn-sm" data-act="delete" title="Remove KML">
              <span class="ms ms-sm">delete</span>
            </button>
          </div>
          <div class="kml-toolbar">
            <button type="button" class="m3-chip-btn" data-act="fly">
              <span class="ms ms-sm">flight_takeoff</span> Fly To
            </button>
            <button type="button" class="m3-chip-btn${isDocOrbit ? ' active' : ''}" data-act="orbit">
              <span class="ms ms-sm">${isDocOrbit ? 'stop_circle' : '360'}</span> ${isDocOrbit ? 'Stop Orbit' : '360° Orbit'}
            </button>
          </div>
          ${
            doc.placemarks?.length
              ? `<div class="pm-list">
                  ${doc.placemarks
                    .slice(0, 20)
                    .map((pm, idx) => {
                      const pmId = `${doc.id}:pm:${idx}`;
                      const isPmOrbit = activeOrbitId === pmId;
                      return `
                      <div class="pm-item">
                        <button type="button" class="pm-row" data-pm-idx="${idx}">
                          <span class="pm-dot" style="background:${pm.color || '#a8c7fa'}"></span>
                          <span>${esc(pm.name)}</span>
                        </button>
                        <button type="button" class="icon-btn-sm${isPmOrbit ? ' active' : ''}" data-pm-orbit="${idx}" title="360° Orbit">
                          <span class="ms ms-sm">360</span>
                        </button>
                      </div>`;
                    })
                    .join('')}
                </div>`
              : ''
          }
        </div>`;
      })
      .join('');

    el.onclick = async (e) => {
      const card = e.target.closest('.kml-card');
      if (!card) return;
      const doc = docs.find((d) => d.id === card.dataset.docId);
      if (!doc) return;

      const actBtn = e.target.closest('[data-act]');
      if (actBtn) {
        const act = actBtn.dataset.act;
        const lookAt = doc.lookAt || doc.placemarks?.find((p) => p.lookAt)?.lookAt || null;
        if (act === 'delete') {
          this.rig.deleteKmlDoc(doc.id);
          this.toast(`Removed "${doc.name}"`, 'info');
        } else if (act === 'fly' && lookAt) {
          await this.rig.flyTo({
            lat: lookAt.center[1],
            lng: lookAt.center[0],
            zoom: lookAt.zoom,
            tilt: lookAt.pitch,
            bearing: lookAt.bearing,
          });
        } else if (act === 'orbit') {
          if (this.rig.state.rigOrbit?.active && this.rig.state.rigOrbit.sourceId === doc.id) {
            await this.rig.stopOrbit();
          } else {
            await this.rig.startOrbit({ label: doc.name, sourceId: doc.id, lookAt });
          }
        }
        return;
      }

      const pmOrb = e.target.closest('[data-pm-orbit]');
      if (pmOrb) {
        const idx = Number(pmOrb.dataset.pmOrbit);
        const pm = doc.placemarks?.[idx];
        if (!pm) return;
        const pmId = `${doc.id}:pm:${idx}`;
        if (this.rig.state.rigOrbit?.active && this.rig.state.rigOrbit.sourceId === pmId) {
          await this.rig.stopOrbit();
        } else {
          await this.rig.startOrbit({ label: pm.name, sourceId: pmId, lookAt: pm.lookAt || doc.lookAt });
        }
        return;
      }

      const pmRow = e.target.closest('[data-pm-idx]');
      if (pmRow) {
        const pm = doc.placemarks?.[Number(pmRow.dataset.pmIdx)];
        if (pm) {
          this.rig.selectKmlPlacemark(pm, doc.id);
          this.toast(`Inspecting "${pm.name}" → Right Screen`, 'ok');
        }
      }
    };
  }
}

customElements.define('lg-kml-view', LgKmlView);
