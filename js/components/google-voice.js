import { searchPlaces } from '../../data/places.js';
import { PLANETS, THEMES } from '../../data/themes.js';
import { SAMPLE_KMLS } from '../../data/sampleKmls.js';

const QUICK_PHRASES = [
  'Fly to VIT Pune',
  'Orbit the Earth',
  'Stop orbit',
  'Send KML',
  'Clean KML',
  'Switch to Mars',
];

export class GoogleVoice extends HTMLElement {
  init({ rig, toast }) {
    this.rig = rig;
    this.toast = toast;
    this._listening = false;
    this._recog = null;
    this.render();
  }

  disconnectedCallback() {
    this._stop();
  }

  render() {
    this.innerHTML = `
      <div class="voice-container">
        <button type="button" class="mic-btn" id="micButton" aria-label="Tap on Mic to Speak">
          <!-- Classic 4-Color Google Microphone SVG -->
          <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path fill="#4285F4" d="M12 14.8c1.9 0 3.4-1.5 3.4-3.4V5.4C15.4 3.5 13.9 2 12 2S8.6 3.5 8.6 5.4v6c0 1.9 1.5 3.4 3.4 3.4z"/>
            <path fill="#34A853" d="M11 19.8h2V23h-2z"/>
            <path fill="#FBBC05" d="M6.7 11.4H4.9c0 3.5 2.6 6.4 6.1 6.9v-1.9c-2.5-.5-4.3-2.5-4.3-5z"/>
            <path fill="#EA4335" d="M17.3 11.4c0 2.9-2.4 5.2-5.3 5.2-.3 0-.7 0-1-.1v1.9c.3 0 .7.1 1 .1 3.9 0 7.1-3.1 7.1-7.1h-1.8z"/>
          </svg>
        </button>

        <div class="voice-prompt" id="voice-prompt">Tap on Mic to Speak</div>
        <div class="voice-message" id="voice-message"></div>

        <div class="voice-examples">
          ${QUICK_PHRASES.map(
            (p) => `<button type="button" class="home-mini-chip" data-phrase="${p}">${p}</button>`
          ).join('')}
        </div>

        <div class="google-voice-bar" aria-hidden="true"></div>
      </div>
    `;

    this.querySelector('#micButton')?.addEventListener('click', () => {
      if (this._listening) this._stop();
      else this._start();
    });

    this.querySelectorAll('[data-phrase]').forEach((btn) => {
      btn.addEventListener('click', () => this.runCommand(btn.dataset.phrase));
    });
  }

  _start() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      this.toast('Web Speech API unavailable — tap a phrase below');
      return;
    }
    const mic = this.querySelector('#micButton');
    const prompt = this.querySelector('#voice-prompt');
    const msg = this.querySelector('#voice-message');

    try {
      const recog = new SpeechRec();
      recog.lang = 'en-US';
      recog.interimResults = true;
      this._recog = recog;

      recog.onstart = () => {
        this._listening = true;
        mic?.classList.add('ripple');
        if (prompt) prompt.textContent = 'Listening…';
      };

      recog.onresult = (e) => {
        const res = e.results[e.results.length - 1];
        const text = res?.[0]?.transcript || '';
        if (msg) msg.textContent = text;
        if (res.isFinal) this.runCommand(text);
      };

      recog.onerror = () => this._stop();
      recog.onend = () => this._stop();
      recog.start();
    } catch {
      this._stop();
    }
  }

  _stop() {
    this._listening = false;
    this.querySelector('#micButton')?.classList.remove('ripple');
    const prompt = this.querySelector('#voice-prompt');
    if (prompt) prompt.textContent = 'Tap on Mic to Speak';
    if (this._recog) {
      try {
        this._recog.stop();
      } catch {
        // Ignore
      }
      this._recog = null;
    }
  }

  async runCommand(raw) {
    const text = String(raw || '').trim();
    const low = text.toLowerCase();
    const msg = this.querySelector('#voice-message');
    if (msg) msg.textContent = `“${text}”`;

    const done = (reply) => {
      if (msg) msg.textContent = reply;
      this.toast(reply);
    };

    try {
      if (/\b(stop|end|pause)\b.*\borbit\b/.test(low)) {
        await this.rig.stopOrbit();
        return done('Stopped 360° Orbit');
      }
      if (/\borbit\b|\brotate\b/.test(low)) {
        const namedPlanet = /\bmars\b/.test(low)
          ? 'mars'
          : /\bmoon\b/.test(low)
            ? 'moon'
            : /\bearth\b/.test(low)
              ? 'earth'
              : null;

        if (namedPlanet) {
          const p = PLANETS[namedPlanet];
          const switched = this.rig.state.planet !== namedPlanet;
          await this.rig.startOrbit({
            planet: namedPlanet,
            label: `Orbit ${p.label}`,
            lookAt: switched ? p.defaultCamera : null,
          });
          return done(`Orbiting ${p.label} across all screens`);
        }

        const placeQuery = low
          .replace(/^(please\s+)?(start\s+)?(orbit|rotate)(\s+around)?(\s+the)?\s*/i, '')
          .trim();
        if (placeQuery) {
          const placeHits = searchPlaces(placeQuery, this.rig.state.planet || 'earth');
          if (placeHits.length) {
            const place = placeHits[0];
            await this.rig.startOrbit({
              planet: place.planet,
              label: `Orbit ${place.name}`,
              lookAt: {
                center: [place.lng, place.lat],
                zoom: place.zoom,
                pitch: place.tilt || 60,
                bearing: place.bearing || 0,
              },
            });
            return done(`Orbiting ${place.name} across all screens`);
          }
        }

        const curPlanet = PLANETS[this.rig.state.planet] || PLANETS.earth;
        await this.rig.startOrbit({ label: `Orbit ${curPlanet.label}` });
        return done(`Orbiting ${curPlanet.label} across all screens`);
      }
      if (/\b(clean|clear)\b.*\bkml\b/.test(low)) {
        await this.rig.cleanKml();
        return done('Cleaned KML overlays');
      }
      if (/\b(clean|clear)\b.*\blogo\b/.test(low)) {
        await this.rig.cleanLogos();
        return done('Cleaned Logo');
      }
      if (/\b(send|load)\b.*\bkml\b/.test(low)) {
        const k = low.includes('mars')
          ? SAMPLE_KMLS[3]
          : low.includes('moon') || low.includes('lunar') || low.includes('apollo')
            ? SAMPLE_KMLS[2]
            : low.includes('palma')
              ? SAMPLE_KMLS[1]
              : SAMPLE_KMLS[0];
        if (k.planet && this.rig.state.planet !== k.planet) await this.rig.setPlanet(k.planet);
        await this.rig.sendKml(k.kml, k.fileName);
        return done(`Sent ${k.title}`);
      }
      if (/\brelaunch\b|\breset\b/.test(low)) {
        await this.rig.resetView();
        return done('Reset view');
      }
      if (/\bcurved\b/.test(low)) {
        this.rig.setRigMode('curved');
        return done('Switched to Curved LG mode');
      }
      if (/\bflat\b|\bwall\b/.test(low)) {
        this.rig.setRigMode('wall');
        return done('Switched to Flat Wall mode');
      }
      if (/^(switch to |go to |explore |show )?(the )?(mars|moon|earth)$/.test(low)) {
        const p = low.includes('mars') ? 'mars' : low.includes('moon') ? 'moon' : 'earth';
        await this.rig.setPlanet(p);
        return done(`Switched to ${p.toUpperCase()}`);
      }

      const theme = THEMES.find((t) => low.includes(t.label.toLowerCase()));
      if (theme) {
        if (theme.planet !== this.rig.state.planet) await this.rig.setPlanet(theme.planet);
        this.rig.setTheme(theme.id);
        return done(`Applied ${theme.label}`);
      }

      const q = low.replace(/^(fly to|go to|show|navigate to|take me to)\s+/i, '').trim();
      const hits = searchPlaces(q, this.rig.state.planet || 'earth');
      if (hits.length) {
        await this.rig.flyTo(hits[0]);
        return done(`Flying to ${hits[0].name}`);
      }

      done(`Heard “${text}” — try “Fly to VIT Pune” or “Orbit the Earth”`);
    } catch (err) {
      done(err.message || 'Rig command failed');
    }
  }
}

customElements.define('google-voice', GoogleVoice);
