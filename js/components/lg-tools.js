import { PLANETS } from '../../data/themes.js';

export class LgTools extends HTMLElement {
  init({ rig, toast }) {
    this.rig = rig;
    this.toast = toast;
    this._pendingAction = null;
    this.render();
    rig.on('state', () => this.syncDynamic());
  }

  render() {
    const st = this.rig.state;
    const planet = st.planet || 'earth';
    const orbiting = Boolean(st.rigOrbit?.active);

    this.innerHTML = `
      <div class="tools-container">
        <!-- Iconic Large Hue-Tinted Material 3 Tonal Pill Buttons (exact lg-web Tools grid) -->
        <div class="tools-grid">
          <button type="button" class="md-tonal-tool tint-purple" data-tool="clean-logo">Clean Logo</button>
          <button type="button" class="md-tonal-tool tint-teal" data-tool="clean-kml">Clean KML</button>
          <button type="button" class="md-tonal-tool tint-green" data-tool="relaunch">Relaunch LG</button>
          <button type="button" class="md-tonal-tool tint-amber" data-tool="orbit" id="tool-orbit-btn">
            ${orbiting ? 'Stop Orbit' : '360° Orbit'}
          </button>
          <button type="button" class="md-tonal-tool tint-blue" data-tool="show-logo">Show Logo</button>
          <button type="button" class="md-tonal-tool tint-red" data-tool="clean-all">Clean All</button>
        </div>

        <!-- Timeline Play/Pause Remote + Spacious Planet Switcher Pills -->
        <div class="tools-extras">
          <button type="button" class="timeline-tool-btn" id="tool-timeline-btn" data-tool="timeline-toggle">
            <span class="material-symbols-outlined" id="tool-timeline-icon">play_pause</span>
            <span id="tool-timeline-label">Timeline Play / Pause</span>
            <span class="timeline-tool-badge" id="tool-timeline-badge" hidden></span>
          </button>

          <div class="tools-planet-grid" id="tools-planet-strip">
            <button type="button" class="planet-tool-btn${planet === 'earth' ? ' active' : ''}" data-planet="earth">
              <span class="material-symbols-outlined">public</span>
              <span>Earth</span>
            </button>
            <button type="button" class="planet-tool-btn${planet === 'moon' ? ' active' : ''}" data-planet="moon">
              <span class="material-symbols-outlined">dark_mode</span>
              <span>Moon</span>
            </button>
            <button type="button" class="planet-tool-btn${planet === 'mars' ? ' active' : ''}" data-planet="mars">
              <span class="material-symbols-outlined">circle</span>
              <span>Mars</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Native M3 Confirmation Dialog -->
      <dialog class="md-dialog" id="tools-confirm-dlg">
        <div class="md-dialog-title" id="tools-dlg-title">Confirm Action</div>
        <div class="md-dialog-body" id="tools-dlg-body">Are you sure?</div>
        <div class="md-dialog-actions">
          <button type="button" class="md-text-btn" id="tools-dlg-cancel">Cancel</button>
          <button type="button" class="md-text-btn" id="tools-dlg-ok">Confirm</button>
        </div>
      </dialog>
    `;

    const dlg = this.querySelector('#tools-confirm-dlg');
    const dlgTitle = this.querySelector('#tools-dlg-title');
    const dlgBody = this.querySelector('#tools-dlg-body');

    const askConfirm = (title, body, fn) => {
      this._pendingAction = fn;
      if (dlgTitle) dlgTitle.textContent = title;
      if (dlgBody) dlgBody.textContent = body;
      dlg?.showModal();
    };

    this.querySelector('#tools-dlg-cancel')?.addEventListener('click', () => {
      this._pendingAction = null;
      dlg?.close();
    });
    this.querySelector('#tools-dlg-ok')?.addEventListener('click', async () => {
      const fn = this._pendingAction;
      this._pendingAction = null;
      dlg?.close();
      if (fn) await fn();
    });

    this.querySelectorAll('[data-tool]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const act = btn.dataset.tool;
        try {
          if (act === 'clean-logo') {
            await this.rig.cleanLogos();
            this.toast('Cleaned Left-Screen Logo');
          } else if (act === 'clean-kml') {
            await this.rig.cleanKml();
            this.toast('Cleaned KML overlays');
          } else if (act === 'show-logo') {
            await this.rig.showLogo('Liquid Galaxy — VIT Pune');
            this.toast('Logo displayed on Left Screen (-1)');
          } else if (act === 'orbit') {
            if (this.rig.state.rigOrbit?.active) {
              await this.rig.stopOrbit();
              this.toast('Stopped 360° Orbit');
            } else {
              await this.rig.startOrbit({ label: 'LG Earth 360° Orbit' });
              this.toast('Started 360° Orbit across all screens');
            }
          } else if (act === 'timeline-toggle') {
            const tl = this.rig.state.kmlTimeline;
            const wasPlaying = Boolean(tl?.active && tl.playing);
            await this.rig.toggleTimeline();
            this.toast(
              tl?.active
                ? wasPlaying
                  ? 'Paused KML Timeline'
                  : 'Playing KML Timeline'
                : 'Toggled KML Timeline on LG Earth'
            );
          } else if (act === 'relaunch') {
            askConfirm('Relaunch LG Earth?', 'This resets all KML overlays, logos, balloons, and returns all screens to full-planet view.', async () => {
              await this.rig.relaunch();
              this.toast('Rig relaunched');
            });
          } else if (act === 'clean-all') {
            askConfirm('Clean All Overlays?', 'Remove all KML layers, logos, balloons, and stop any active orbit across all screens?', async () => {
              await this.rig.cleanAll();
              this.toast('Cleaned all rig overlays');
            });
          }
        } catch (err) {
          this.toast(err.message || 'Rig command failed — check Settings');
        }
      });
    });

    this.querySelector('#tools-planet-strip')?.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-planet]');
      if (!btn) return;
      try {
        await this.rig.setPlanet(btn.dataset.planet);
        this.toast(`Switched rig to ${PLANETS[btn.dataset.planet]?.label}`);
      } catch (err) {
        this.toast(err.message || 'Could not switch planet — check Settings');
      }
    });
  }

  syncDynamic() {
    const st = this.rig.state;
    const planet = st.planet || 'earth';
    const orbitBtn = this.querySelector('#tool-orbit-btn');
    if (orbitBtn) orbitBtn.textContent = st.rigOrbit?.active ? 'Stop Orbit' : '360° Orbit';

    const tlBtn = this.querySelector('#tool-timeline-btn');
    const tlIcon = this.querySelector('#tool-timeline-icon');
    const tlLabel = this.querySelector('#tool-timeline-label');
    const tlBadge = this.querySelector('#tool-timeline-badge');
    const tl = st.kmlTimeline;
    if (tlBtn && tlIcon && tlLabel) {
      if (tl?.active) {
        tlBtn.classList.toggle('active', Boolean(tl.playing));
        tlIcon.textContent = tl.playing ? 'pause' : 'play_arrow';
        tlLabel.textContent = tl.playing ? 'Pause Timeline' : 'Play Timeline';
        if (tlBadge) {
          const d = new Date(tl.currentMs);
          tlBadge.textContent = Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(11, 19) + 'Z';
          tlBadge.hidden = !tlBadge.textContent;
        }
      } else {
        tlBtn.classList.remove('active');
        tlIcon.textContent = 'play_pause';
        tlLabel.textContent = 'Timeline Play / Pause';
        if (tlBadge) tlBadge.hidden = true;
      }
    }

    this.querySelectorAll('#tools-planet-strip [data-planet]').forEach((b) => {
      b.classList.toggle('active', b.dataset.planet === planet);
    });
  }
}

customElements.define('lg-tools', LgTools);
