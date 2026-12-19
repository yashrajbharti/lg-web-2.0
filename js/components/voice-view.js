import { searchPlaces } from '../../data/places.js';
import { THEMES } from '../../data/themes.js';
import { SAMPLE_KMLS } from '../../data/sampleKmls.js';

function esc(s) {
  return String(s || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

const EXAMPLE_COMMANDS = [
  'Fly to VIT Pune',
  'Fly to Tokyo',
  'Switch to Mars',
  'Fly to Olympus Mons',
  'Switch to Moon',
  'Start orbit',
  'Stop orbit',
  'Send hubs KML',
  'Clean KML',
  'Curved mode',
  'Earth at night',
  'Reset view',
];

export class LgVoiceView extends HTMLElement {
  init({ rig, toast }) {
    this.rig = rig;
    this.toast = toast;
    this._listening = false;
    this._recog = null;
    this.render();
  }

  disconnectedCallback() {
    this._stopListening();
  }

  render() {
    const supported = Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
    this.innerHTML = `
      <div class="view-stack">
        <section class="m3-card voice-hero">
          <div class="voice-orb-wrap">
            <button type="button" class="voice-orb" id="btn-voice-mic" aria-label="Start voice command">
              <span class="ms" style="font-size:36px;">mic</span>
            </button>
          </div>
          <div class="voice-status" id="voice-status">
            ${supported ? 'Tap the mic and speak a rig command' : 'Web Speech API unavailable here — tap any command below'}
          </div>
          <div class="voice-transcript" id="voice-transcript">“Fly to VIT Pune”</div>
          <div class="voice-result" id="voice-result"></div>
        </section>

        <section class="m3-card">
          <div class="section-head">
            <span>Tap-to-Run Voice Commands</span>
            <span class="mono-dim">INTENT PARSER</span>
          </div>
          <div class="voice-chips">
            ${EXAMPLE_COMMANDS.map(
              (cmd) => `<button type="button" class="m3-chip-btn" data-voice-cmd="${esc(cmd)}">${esc(cmd)}</button>`
            ).join('')}
          </div>
        </section>
      </div>
    `;

    this.querySelector('#btn-voice-mic')?.addEventListener('click', () => {
      if (this._listening) this._stopListening();
      else this._startListening();
    });

    this.querySelectorAll('[data-voice-cmd]').forEach((btn) => {
      btn.addEventListener('click', () => this.executeTranscript(btn.dataset.voiceCmd));
    });
  }

  _startListening() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      this.toast('Speech Recognition requires Chrome / Safari — tap a chip below instead', 'warn');
      return;
    }

    const orb = this.querySelector('#btn-voice-mic');
    const status = this.querySelector('#voice-status');
    const transcriptEl = this.querySelector('#voice-transcript');

    try {
      const recog = new SpeechRec();
      recog.lang = 'en-US';
      recog.interimResults = true;
      recog.maxAlternatives = 1;
      this._recog = recog;

      recog.onstart = () => {
        this._listening = true;
        orb?.classList.add('listening');
        if (status) status.textContent = 'Listening… speak now';
      };

      recog.onresult = (e) => {
        const res = e.results[e.results.length - 1];
        const text = res?.[0]?.transcript || '';
        if (transcriptEl) transcriptEl.textContent = `“${text}”`;
        if (res.isFinal) {
          this.executeTranscript(text);
        }
      };

      recog.onerror = (e) => {
        if (status) status.textContent = `Mic error: ${e.error || 'unavailable'}`;
        this._stopListening();
      };

      recog.onend = () => {
        this._stopListening();
      };

      recog.start();
    } catch (err) {
      this.toast(err?.message || 'Unable to start microphone', 'err');
    }
  }

  _stopListening() {
    this._listening = false;
    this.querySelector('#btn-voice-mic')?.classList.remove('listening');
    const status = this.querySelector('#voice-status');
    if (status && status.textContent.startsWith('Listening')) {
      status.textContent = 'Tap the mic and speak a rig command';
    }
    if (this._recog) {
      try {
        this._recog.stop();
      } catch {
        // Ignore
      }
      this._recog = null;
    }
  }

  async executeTranscript(raw) {
    const text = String(raw || '').trim();
    const low = text.toLowerCase();
    const transcriptEl = this.querySelector('#voice-transcript');
    const resultEl = this.querySelector('#voice-result');
    if (transcriptEl) transcriptEl.textContent = `“${text}”`;

    const reply = (msg, ok = true) => {
      if (resultEl) {
        resultEl.className = `voice-result ${ok ? 'ok' : 'warn'}`;
        resultEl.textContent = msg;
      }
      this.toast(msg, ok ? 'ok' : 'warn');
    };

    try {
      if (/\b(stop|pause|end)\b.*\borbit\b|\bstop rotating\b/.test(low)) {
        await this.rig.stopOrbit();
        return reply('Stopped 360° Orbit');
      }
      if (/\b(orbit|rotate|spin)\b/.test(low)) {
        await this.rig.startOrbit({ label: 'Voice 360° Orbit' });
        return reply('Started 360° Orbit across all screens');
      }
      if (/\b(clean all|clear all|reset rig|relaunch)\b/.test(low)) {
        await this.rig.cleanAll();
        return reply('Cleaned KML, Logo & Balloon');
      }
      if (/\b(clean|clear|remove)\b.*\bkml\b/.test(low)) {
        await this.rig.cleanKml();
        return reply('Cleared KML overlays');
      }
      if (/\b(send|load|show)\b.*\b(hub|vit|pune|network)\b/.test(low)) {
        const s = SAMPLE_KMLS[0];
        if (this.rig.state.planet !== 'earth') await this.rig.setPlanet('earth');
        await this.rig.sendKml(s.kml, s.fileName);
        return reply('Sent LG Global Hubs (VIT Pune) KML');
      }
      if (/\b(send|load|show)\b.*\b(palma|volcano|kml)\b/.test(low)) {
        const s = SAMPLE_KMLS[1];
        if (this.rig.state.planet !== 'earth') await this.rig.setPlanet('earth');
        await this.rig.sendKml(s.kml, s.fileName);
        return reply('Sent La Palma Volcano KML');
      }
      if (/\b(curved)\b/.test(low)) {
        this.rig.setRigMode('curved');
        return reply('Switched rig to Curved LG mode');
      }
      if (/\b(flat|wall)\b/.test(low)) {
        this.rig.setRigMode('wall');
        return reply('Switched rig to Flat Wall mode');
      }
      if (/\b(reset view|whole earth|full moon|whole mars)\b/.test(low)) {
        await this.rig.resetView();
        return reply('Reset rig camera view');
      }
      if (/\b(zoom in|closer)\b/.test(low)) {
        this.rig.streamCamera({ zoom: Math.min(18, (this.rig.state.camera.zoom || 3) + 1.8) });
        return reply('Zoomed in');
      }
      if (/\b(zoom out|further|farther)\b/.test(low)) {
        this.rig.streamCamera({ zoom: Math.max(1.4, (this.rig.state.camera.zoom || 5) - 1.8) });
        return reply('Zoomed out');
      }
      if (/\b2d\b|top down/.test(low)) {
        this.rig.streamCamera({ pitch: 0 });
        return reply('Switched to 2D Top-Down');
      }
      if (/\b3d\b|tilt/.test(low)) {
        this.rig.streamCamera({ pitch: 58 });
        return reply('Switched to 3D Tilted View');
      }

      // Planet switch without specific destination
      if (/^(switch to |go to |explore |show )?(the )?(mars|moon|earth)$/.test(low)) {
        const planet = low.includes('mars') ? 'mars' : low.includes('moon') ? 'moon' : 'earth';
        await this.rig.setPlanet(planet);
        return reply(`Switched rig to ${planet.toUpperCase()}`);
      }

      // Map theme match
      const matchedTheme = THEMES.find((t) => low.includes(t.label.toLowerCase()));
      if (matchedTheme) {
        if (matchedTheme.planet !== this.rig.state.planet) {
          await this.rig.setPlanet(matchedTheme.planet);
        }
        this.rig.setTheme(matchedTheme.id);
        return reply(`Applied ${matchedTheme.label} style`);
      }

      // Destination fly-to match
      const placeQuery = low
        .replace(/^(fly to|go to|show me|show|navigate to|take me to|find)\s+/i, '')
        .trim();
      const hits = searchPlaces(placeQuery, this.rig.state.planet || 'earth');
      if (hits.length) {
        await this.rig.flyTo(hits[0]);
        return reply(`Flying rig → ${hits[0].name}`);
      }

      reply(`Didn’t match “${text}” — try “Fly to VIT Pune”, “Switch to Mars”, or “Start orbit”`, false);
    } catch (err) {
      reply(err.message || 'Rig command failed', false);
    }
  }
}

customElements.define('lg-voice-view', LgVoiceView);
