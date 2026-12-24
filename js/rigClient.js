/**
 * Dual-Channel LG Web Phone Controller Client (100% Vanilla ES Module).
 *
 * Connects to any running `lg-earth` rig (dev `:5173`, standalone `:3000`, LAN IP, or `ngrok` HTTPS)
 * using BOTH:
 *  1. Drop-in REST API (`/api/lg-connection/*`) with `ngrok-skip-browser-warning: true`
 *  2. Live 60 FPS WebSocket (`/lgws`) as `role: 'controller'` (never counted as a display screen!)
 *     for smooth touch steering, planet/theme/layer switching, and live rig telemetry sync.
 */
import { PLANETS } from '../data/themes.js';

const STORAGE_URL = 'lgctrl.rigUrl';
const STORAGE_CHANNEL = 'lgctrl.channel';

export function normalizeRigUrl(raw) {
  const s = String(raw || '').trim().replace(/\/+$/, '');
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  if (/^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(s)) {
    return `http://${s}`;
  }
  return `https://${s}`;
}

export function rigUrlToWsUrl(rigUrl) {
  try {
    const u = new URL(rigUrl);
    const proto = u.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${u.host}/lgws`;
  } catch {
    return null;
  }
}

export function rangeToZoom(rangeMeters, lat = 0) {
  const r = Math.max(250, Number(rangeMeters) || 150000);
  const cosLat = Math.max(0.2, Math.cos((lat * Math.PI) / 180));
  const z = Math.log2((40075016 * cosLat) / (r * 0.65));
  return Math.max(1.2, Math.min(18, z));
}

export function zoomToRangeKm(zoom, lat = 0, radiusKm = 6371) {
  const cosLat = Math.max(0.2, Math.cos((lat * Math.PI) / 180));
  const earthM = (40075016 * cosLat) / (Math.pow(2, zoom) * 0.65);
  return (earthM / 1000) * (radiusKm / 6371);
}

export class LgRigClient {
  constructor() {
    this.tabId = `phone-${Math.random().toString(36).slice(2, 9)}`;
    this.seq = 0;
    this.listeners = new Map();

    // Bootstrap URL & Channel from query params or localStorage
    const params = new URLSearchParams(window.location.search);
    const paramUrl = params.get('rig') || params.get('url');
    const paramChannel = params.get('channel');
    const savedUrl = this._readStorage(STORAGE_URL);
    const savedChannel = this._readStorage(STORAGE_CHANNEL);

    this.rigUrl = normalizeRigUrl(paramUrl || savedUrl || 'http://127.0.0.1:5173');
    this.channel = (paramChannel || savedChannel || 'lgearth-sync-v1').trim() || 'lgearth-sync-v1';

    this.status = {
      http: 'idle', // 'idle' | 'checking' | 'connected' | 'error'
      ws: 'disconnected', // 'disconnected' | 'connecting' | 'connected'
      lastError: '',
      latencyMs: null,
      httpScreenCount: 0,
    };

    this.peers = new Map();
    this.logs = [];

    // Mirrored live rig state (updated via FULL_STATE / PATCH_STATE / CAMERA)
    this.state = {
      camera: { center: [8, 28], zoom: 2.35, bearing: 0, pitch: 20, projection: 'globe' },
      rig: { mode: 'wall', totalScreens: 3, rigAngleDeg: 36, bezelPx: 0, autoFov: true },
      planet: 'earth',
      theme: 'blue-marble',
      layers: {
        earthquakes: false,
        satellites: false,
        flights: false,
        cables: false,
        terminator: false,
        buildings: false,
        planetaryMissions: true,
        planetaryGeology: true,
        planetaryGrid: false,
      },
      fx: { autoOrbit: true, glow: 1.0 },
      kmlDocs: [],
      kmlTimeline: null,
      kmlTour: null,
      rigLogo: null,
      rigBalloon: null,
      rigOrbit: { active: false, target: null, label: null, sourceId: null, speedDegPerSec: 14 },
      streetView: null,
      selectedFeature: null,
    };

    this._ws = null;
    this._wsShouldRun = false;
    this._reconnectTimer = null;
    this._heartbeatTimer = null;
    this._pruneTimer = null;
    this._lastCamSend = 0;
    this._pendingCam = null;
    this._camRaf = null;
  }

  _readStorage(key) {
    try {
      return localStorage.getItem(key) || '';
    } catch {
      return '';
    }
  }

  _writeStorage(key, val) {
    try {
      if (val) localStorage.setItem(key, val);
      else localStorage.removeItem(key);
    } catch {
      // Ignore storage errors
    }
  }

  on(event, fn) {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event).add(fn);
    return () => this.listeners.get(event)?.delete(fn);
  }

  _emit(event, payload) {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const fn of set) fn(payload);
  }

  getScreenPeers() {
    return Array.from(this.peers.values())
      .filter((p) => p.role !== 'controller')
      .sort((a, b) => (a.screenIndex ?? 0) - (b.screenIndex ?? 0));
  }

  isConnected() {
    return this.status.ws === 'connected' || this.status.http === 'connected';
  }

  /**
   * Connect (or reconnect) to a Rig URL + Channel over both REST and WebSocket.
   */
  async connect(rigUrl = this.rigUrl, channel = this.channel) {
    const cleanUrl = normalizeRigUrl(rigUrl);
    const cleanChannel = String(channel || 'lgearth-sync-v1').trim() || 'lgearth-sync-v1';
    if (!cleanUrl) {
      this.status.http = 'error';
      this.status.lastError = 'Please enter a valid Rig URL';
      this._emit('status', this.status);
      return false;
    }

    this.rigUrl = cleanUrl;
    this.channel = cleanChannel;
    this._writeStorage(STORAGE_URL, cleanUrl);
    this._writeStorage(STORAGE_CHANNEL, cleanChannel);

    this.peers.clear();
    this._emit('peers', []);

    // Connect live WebSocket immediately in parallel with HTTP ping
    this._startWebSocket();
    return await this.checkConnection();
  }

  disconnect() {
    this._wsShouldRun = false;
    clearTimeout(this._reconnectTimer);
    clearInterval(this._heartbeatTimer);
    clearInterval(this._pruneTimer);
    if (this._ws) {
      try {
        this._sendWs({ type: 'BYE', tabId: this.tabId });
        this._ws.close();
      } catch {
        // Ignore close errors
      }
      this._ws = null;
    }
    this.status.ws = 'disconnected';
    this.status.http = 'idle';
    this.peers.clear();
    this._emit('peers', []);
    this._emit('status', this.status);
  }

  async checkConnection() {
    this.status.http = 'checking';
    this.status.lastError = '';
    this._emit('status', this.status);

    const t0 = performance.now();
    try {
      const res = await fetch(`${this.rigUrl}/api/lg-connection/check-connection`, {
        method: 'GET',
        headers: {
          'X-LGWeb-Channel': this.channel,
          'ngrok-skip-browser-warning': 'true',
        },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json().catch(() => ({}));
      this.status.http = 'connected';
      this.status.latencyMs = Math.max(1, Math.round(performance.now() - t0));
      this.status.httpScreenCount = Number(json?.data?.screens) || 0;
      this.status.lastError = '';
      this._emit('status', this.status);
      return true;
    } catch (err) {
      this.status.http = 'error';
      this.status.latencyMs = null;
      const mixed =
        window.location.protocol === 'https:' && this.rigUrl.startsWith('http://');
      this.status.lastError = mixed
        ? 'Blocked by HTTPS Mixed Content — use an ngrok https:// URL for this rig.'
        : err?.message || 'Unable to reach LG Web rig';
      this._emit('status', this.status);
      return false;
    }
  }

  _startWebSocket() {
    clearTimeout(this._reconnectTimer);
    clearInterval(this._heartbeatTimer);
    clearInterval(this._pruneTimer);
    if (this._ws) {
      try {
        this._ws.onclose = null;
        this._ws.close();
      } catch {
        // Ignore
      }
      this._ws = null;
    }

    const wsUrl = rigUrlToWsUrl(this.rigUrl);
    if (!wsUrl) return;
    if (window.location.protocol === 'https:' && wsUrl.startsWith('ws://')) {
      this.status.ws = 'disconnected';
      this.status.lastError = 'Use an https:// URL (e.g. ngrok) for live sync.';
      this._emit('status', this.status);
      return;
    }

    this._wsShouldRun = true;
    this.status.ws = 'connecting';
    this._emit('status', this.status);

    try {
      const ws = new WebSocket(wsUrl);
      this._ws = ws;

      ws.onopen = () => {
        if (this._ws !== ws) return;
        this.status.ws = 'connected';
        this.status.lastError = '';
        this._emit('status', this.status);

        // Join the target rig sync channel & announce controller presence
        this._sendRaw({ type: 'JOIN_CHANNEL', channel: this.channel });
        this._sendWs({ type: 'HELLO', peer: this._peerPayload() });
        this._sendWs({ type: 'REQUEST_STATE' });

        this._heartbeatTimer = setInterval(() => {
          this._sendWs({ type: 'HEARTBEAT', peer: this._peerPayload() });
        }, 2000);

        this._pruneTimer = setInterval(() => {
          const now = Date.now();
          let changed = false;
          for (const [id, peer] of this.peers.entries()) {
            if (now - peer.lastSeen > 5500) {
              this.peers.delete(id);
              changed = true;
            }
          }
          if (changed) this._emit('peers', this.getScreenPeers());
        }, 2500);
      };

      ws.onmessage = (e) => {
        let msg;
        try {
          msg = JSON.parse(e.data);
        } catch {
          return;
        }
        this._handleWsMessage(msg);
      };

      ws.onerror = () => {
        // Handled cleanly in onclose
      };

      ws.onclose = () => {
        if (this._ws !== ws) return;
        clearInterval(this._heartbeatTimer);
        clearInterval(this._pruneTimer);
        this._ws = null;
        this.status.ws = 'disconnected';
        this._emit('status', this.status);
        if (this._wsShouldRun) {
          this._reconnectTimer = setTimeout(() => this._startWebSocket(), 2600);
        }
      };
    } catch {
      this.status.ws = 'disconnected';
      this._emit('status', this.status);
    }
  }

  _peerPayload() {
    return {
      tabId: this.tabId,
      screenIndex: 999,
      role: 'controller',
      mode: 'controller',
      lastSeen: Date.now(),
    };
  }

  _sendRaw(obj) {
    if (!this._ws || this._ws.readyState !== WebSocket.OPEN) return false;
    try {
      this._ws.send(JSON.stringify(obj));
      return true;
    } catch {
      return false;
    }
  }

  _sendWs(msg) {
    return this._sendRaw({
      ...msg,
      channel: this.channel,
      senderId: this.tabId,
      seq: ++this.seq,
      ts: Date.now(),
    });
  }

  _handleWsMessage(msg) {
    if (!msg || msg.senderId === this.tabId) return;

    switch (msg.type) {
      case 'HELLO':
      case 'HEARTBEAT': {
        if (msg.peer && msg.peer.tabId !== this.tabId) {
          const isNew = !this.peers.has(msg.peer.tabId);
          this.peers.set(msg.peer.tabId, { ...msg.peer, lastSeen: Date.now() });
          if (msg.type === 'HELLO' || isNew) {
            this._sendWs({ type: 'HEARTBEAT', peer: this._peerPayload() });
          }
          this._emit('peers', this.getScreenPeers());
        }
        break;
      }

      case 'BYE': {
        if (this.peers.delete(msg.tabId)) {
          this._emit('peers', this.getScreenPeers());
        }
        break;
      }

      case 'FULL_STATE': {
        if (!msg.state) return;
        this._mergeState(msg.state);
        this._emit('state', this.state);
        this._emit('camera', { ...this.state.camera, _initial: true });
        break;
      }

      case 'PATCH_STATE': {
        if (!msg.patch) return;
        this._mergeState(msg.patch);
        this._emit('state', this.state);
        if (msg.patch.camera) this._emit('camera', this.state.camera);
        break;
      }

      case 'CAMERA': {
        if (!msg.camera) return;
        this.state.camera = { ...this.state.camera, ...msg.camera };
        this._emit('camera', this.state.camera);
        break;
      }

      case 'SV_VIEW': {
        if (msg.view && this.state.streetView) {
          this.state.streetView = { ...this.state.streetView, ...msg.view };
          this._emit('state', this.state);
        }
        break;
      }

      case 'LG_LOG_HISTORY': {
        if (Array.isArray(msg.logs)) {
          this.logs = msg.logs.slice(0, 25);
          this._emit('logs', this.logs);
        }
        break;
      }

      case 'LG_COMMAND': {
        if (msg.command) {
          this.logs.unshift({
            time: msg.command.time || new Date().toISOString().slice(11, 19) + 'Z',
            action: msg.command.action,
            summary: msg.command.summary || msg.command.action,
          });
          if (this.logs.length > 25) this.logs.length = 25;
          this._emit('logs', this.logs);
        }
        break;
      }
    }
  }

  _mergeState(p) {
    if (p.camera) this.state.camera = { ...this.state.camera, ...p.camera };
    if (p.rig) this.state.rig = { ...this.state.rig, ...p.rig };
    if (p.layers) this.state.layers = { ...this.state.layers, ...p.layers };
    if (p.fx) this.state.fx = { ...this.state.fx, ...p.fx };
    if (p.planet !== undefined) this.state.planet = p.planet;
    if (p.theme !== undefined) this.state.theme = p.theme;
    if (p.kmlDocs !== undefined) this.state.kmlDocs = p.kmlDocs;
    if (p.kmlTimeline !== undefined) this.state.kmlTimeline = p.kmlTimeline;
    if (p.kmlTour !== undefined) this.state.kmlTour = p.kmlTour;
    if (p.rigLogo !== undefined) this.state.rigLogo = p.rigLogo;
    if (p.rigBalloon !== undefined) this.state.rigBalloon = p.rigBalloon;
    if (p.rigOrbit !== undefined) this.state.rigOrbit = p.rigOrbit;
    if (p.streetView !== undefined) this.state.streetView = p.streetView;
    if (p.selectedFeature !== undefined) this.state.selectedFeature = p.selectedFeature;
  }

  async postRest(endpoint, body = {}) {
    const res = await fetch(`${this.rigUrl}/api/lg-connection/${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-LGWeb-Channel': this.channel,
        'ngrok-skip-browser-warning': 'true',
      },
      body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json?.message || `HTTP ${res.status}`);
    if (this.status.http !== 'connected') {
      this.status.http = 'connected';
      this._emit('status', this.status);
    }
    return json;
  }

  // ---------- HIGH-LEVEL CONTROLLER COMMANDS ----------

  patchState(patch) {
    this._mergeState(patch);
    const sent = this._sendWs({ type: 'PATCH_STATE', patch });
    this._emit('state', this.state);
    return sent;
  }

  /**
   * 60 FPS live camera streaming (touchpad pan, zoom, tilt, rotate).
   */
  streamCamera(nextCam, { immediate = false } = {}) {
    const cam = { ...this.state.camera, ...nextCam, projection: 'globe' };
    this.state.camera = cam;
    this._emit('camera', { ...cam, _local: true });

    // Cancel any active orbit/tour on the rig when user actively steers from the controller map
    if (this.state.rigOrbit?.active) {
      this.patchState({ rigOrbit: { active: false, target: null, label: null, sourceId: null } });
    }
    if (this.state.kmlTour?.playing) {
      this.patchState({ kmlTour: { ...this.state.kmlTour, playing: false } });
    }

    if (immediate) {
      if (this._camRaf) {
        cancelAnimationFrame(this._camRaf);
        this._camRaf = null;
      }
      this._pendingCam = null;
      this._lastCamSend = performance.now();
      const sent = this._sendWs({ type: 'CAMERA', camera: cam });
      if (!sent && this.status.http === 'connected' && cam.center) {
        const [lng, lat] = cam.center;
        const elev = Math.round(zoomToRangeKm(cam.zoom || 12, lat) * 1000);
        this.postRest('flyto', {
          latitude: lat,
          longitude: lng,
          elevation: elev,
          tilt: cam.pitch || 55,
          bearing: cam.bearing || 0,
        }).catch(() => {});
      }
      return;
    }

    const now = performance.now();
    if (now - this._lastCamSend >= 16) {
      this._lastCamSend = now;
      this._sendWs({ type: 'CAMERA', camera: cam });
      return;
    }
    this._pendingCam = cam;
    if (!this._camRaf) {
      this._camRaf = requestAnimationFrame(() => {
        this._camRaf = null;
        if (this._pendingCam) {
          this._lastCamSend = performance.now();
          this._sendWs({ type: 'CAMERA', camera: this._pendingCam });
          this._pendingCam = null;
        }
      });
    }
  }

  async setPlanet(planetId) {
    const p = PLANETS[planetId] || PLANETS.earth;
    this.patchState({
      planet: p.id,
      theme: p.defaultTheme,
      selectedFeature: null,
      rigOrbit: { active: false, target: null, label: null, sourceId: null },
    });
    const fly = { ...p.defaultCamera, duration: 950 };
    if (this._ws && this._ws.readyState === WebSocket.OPEN) {
      this._sendWs({ type: 'FLY_TO', fly });
      return true;
    }
    await this.postRest('planet', { planet: p.id });
    return true;
  }

  setTheme(themeId) {
    this.patchState({ theme: themeId });
  }

  setRigMode(mode) {
    this.patchState({ rig: { mode } });
  }

  toggleLayer(key) {
    const cur = Boolean(this.state.layers?.[key]);
    this.patchState({ layers: { [key]: !cur } });
  }

  toggleAutoOrbit() {
    const cur = Boolean(this.state.fx?.autoOrbit);
    this.patchState({ fx: { autoOrbit: !cur } });
  }

  async flyTo({ lat, lng, elevation, zoom, tilt = 55, bearing = 0, planet = null, duration = 1800 }) {
    if (planet && PLANETS[planet] && planet !== this.state.planet) {
      const p = PLANETS[planet];
      this.patchState({
        planet: p.id,
        theme: p.defaultTheme,
        selectedFeature: null,
      });
    }

    const resolvedZoom = Number.isFinite(zoom) ? zoom : rangeToZoom(elevation || 15000, lat);
    const fly = {
      center: [Number(lng), Number(lat)],
      zoom: resolvedZoom,
      pitch: Math.max(0, Math.min(80, Number(tilt) || 0)),
      bearing: Number(bearing) || 0,
      projection: 'globe',
      duration,
    };

    // Stop any active orbit before flying
    if (this.state.rigOrbit?.active) {
      this.patchState({ rigOrbit: { active: false, target: null, label: null, sourceId: null } });
    }

    // Prefer REST for flyto when HTTP is connected so it logs in the rig API console
    // AND works for isolated rig.html rooms; also broadcast WS FLY_TO for custom zoom/moon/mars!
    if (this._ws && this._ws.readyState === WebSocket.OPEN) {
      this._sendWs({ type: 'FLY_TO', fly });
      this.state.camera = { ...this.state.camera, ...fly };
      this._emit('camera', this.state.camera);
      return true;
    }

    await this.postRest('flyto', {
      latitude: Number(lat),
      longitude: Number(lng),
      elevation: Number(elevation) || 15000,
      tilt: Number(tilt) || 55,
      bearing: Number(bearing) || 0,
    });
    return true;
  }

  async resetView() {
    const p = PLANETS[this.state.planet] || PLANETS.earth;
    if (this.state.rigOrbit?.active) {
      this.patchState({ rigOrbit: { active: false, target: null, label: null, sourceId: null } });
    }
    const fly = { ...p.defaultCamera, duration: 1200 };
    if (this._ws && this._ws.readyState === WebSocket.OPEN) {
      this._sendWs({ type: 'FLY_TO', fly });
    } else {
      await this.postRest('relaunch-lg', {});
    }
  }

  async startOrbit({
    label = '360° Orbit',
    sourceId = 'phone-orbit',
    lookAt = null,
    planet = null,
    speedDegPerSec = 14,
  } = {}) {
    const targetPlanet = planet && PLANETS[planet] ? PLANETS[planet] : null;
    const switchingPlanet = Boolean(targetPlanet && targetPlanet.id !== this.state.planet);
    const base = lookAt || (switchingPlanet ? targetPlanet.defaultCamera : this.state.camera);
    const target = {
      center: base?.center || this.state.camera.center,
      zoom: Number.isFinite(base?.zoom)
        ? Math.max(4.5, base.zoom)
        : Math.max(11, this.state.camera.zoom),
      pitch: Math.max(54, Math.min(72, Number(base?.pitch) || 60)),
      bearing: Number(base?.bearing) || 0,
      projection: 'globe',
    };

    if (this._ws && this._ws.readyState === WebSocket.OPEN) {
      const patch = {
        rigOrbit: { active: true, label, sourceId, speedDegPerSec, target },
      };
      if (switchingPlanet) {
        patch.planet = targetPlanet.id;
        patch.theme = targetPlanet.defaultTheme;
        patch.selectedFeature = null;
      }
      this.patchState(patch);
      this.state.camera = { ...this.state.camera, ...target };
      this._emit('camera', this.state.camera);
      this._sendWs({ type: 'FLY_TO', fly: { ...target, duration: 1400 } });
      return true;
    }
    if (switchingPlanet) {
      await this.postRest('planet', { planet: targetPlanet.id });
    }
    await this.postRest('start-orbit', {});
    return true;
  }

  async stopOrbit() {
    if (this._ws && this._ws.readyState === WebSocket.OPEN) {
      this.patchState({ rigOrbit: { active: false, target: null, label: null, sourceId: null } });
      return true;
    }
    await this.postRest('stop-orbit', {});
    return true;
  }

  setOrbitSpeed(speedDegPerSec) {
    if (!this.state.rigOrbit?.active) return;
    this.patchState({ rigOrbit: { ...this.state.rigOrbit, speedDegPerSec } });
  }

  async sendKml(kml, filename = 'phone-upload.kml', opts = {}) {
    const body = { kml, filename };
    if (opts.autoPlayTour !== undefined) body.autoPlayTour = Boolean(opts.autoPlayTour);
    if (opts.replace !== undefined) body.replace = Boolean(opts.replace);
    if (opts.assets && typeof opts.assets === 'object') body.assets = opts.assets;
    const res = await this.postRest('send-kml', body);
    this.state.lastKmlName = filename;
    this._emit('state', this.state);
    return res;
  }

  async sendKmzFile(file) {
    const buf = await file.arrayBuffer();
    const bytes = new Uint8Array(buf);
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    const kmzBase64 = btoa(binary);
    const res = await this.postRest('send-kml', { kmzBase64, filename: file.name });
    this.state.lastKmlName = file.name;
    this._emit('state', this.state);
    return res;
  }

  async timelineControl(action = 'toggle', extra = {}) {
    const tl = this.state.kmlTimeline;
    const act = String(action || 'toggle').toLowerCase();
    try {
      const res = await this.postRest('timeline', { action: act, ...extra });
      if (tl?.active && (act === 'play' || act === 'pause' || act === 'toggle')) {
        const nextPlaying = act === 'play' ? true : act === 'pause' ? false : !tl.playing;
        this.state.kmlTimeline = { ...tl, playing: nextPlaying };
        this._emit('state', this.state);
      }
      return res;
    } catch (err) {
      if (this._ws && this._ws.readyState === WebSocket.OPEN && tl?.active) {
        const nextPlaying = act === 'play' ? true : act === 'pause' ? false : !tl.playing;
        this.patchState({ kmlTimeline: { ...tl, playing: nextPlaying } });
        return { message: `Timeline ${nextPlaying ? 'playing' : 'paused'}` };
      }
      throw err;
    }
  }

  async toggleTimeline() {
    const tl = this.state.kmlTimeline;
    if (tl?.active) {
      return await this.timelineControl(tl.playing ? 'pause' : 'play');
    }
    return await this.timelineControl('toggle');
  }

  async tourControl(action = 'toggle') {
    const act = String(action || 'toggle').toLowerCase();
    return await this.postRest('tour', { action: act });
  }

  async showLogo(title = 'LG Web — VIT Pune', imageUrl = '') {
    return await this.postRest('show-logo', {
      title,
      imageUrl,
      kml: `<kml><Document><ScreenOverlay><name>${title}</name></ScreenOverlay></Document></kml>`,
    });
  }

  async cleanLogos() {
    return await this.postRest('clean-logos', {});
  }

  async showBalloon(title, html) {
    return await this.postRest('show-balloon', { title, html });
  }

  async cleanBalloon() {
    return await this.postRest('clean-balloon', {});
  }

  async cleanKml() {
    const res = await this.postRest('clean-visualization', {});
    this.state.lastKmlName = null;
    this._emit('state', this.state);
    return res;
  }

  async cleanAll() {
    await this.cleanKml();
    await this.cleanBalloon();
    await this.cleanLogos();
    if (this.state.rigOrbit?.active) await this.stopOrbit();
  }

  async relaunch() {
    return await this.postRest('relaunch-lg', {});
  }

  selectKmlPlacemark(pm, docId = null) {
    this.patchState({
      selectedFeature: { type: 'kml', docId, ...pm },
      rigBalloon: null,
    });
    if (pm.lookAt) {
      this._sendWs({ type: 'FLY_TO', fly: { ...pm.lookAt, duration: 1500 } });
    }
  }

  deleteKmlDoc(docId) {
    const docs = this.state.kmlDocs || [];
    const doc = docs.find((d) => d.id === docId);
    const remaining = docs.filter((d) => d.id !== docId);
    const sel = this.state.selectedFeature;
    const clearSel =
      sel?.type === 'kml' &&
      (sel.docId === docId || (doc?.placemarks || []).some((pm) => pm.name === sel.name));
    const stopOrbit =
      this.state.rigOrbit?.active &&
      (String(this.state.rigOrbit.sourceId || '').startsWith(docId) ||
        this.state.rigOrbit.label === doc?.name);
    this.patchState({
      kmlDocs: remaining,
      ...(clearSel ? { selectedFeature: null } : {}),
      ...(stopOrbit ? { rigOrbit: { active: false, target: null, label: null, sourceId: null } } : {}),
    });
  }

  streamStreetView(view) {
    if (!this.state.streetView) return;
    this.state.streetView = { ...this.state.streetView, ...view };
    this._sendWs({ type: 'SV_VIEW', view });
  }

  exitStreetView() {
    this.patchState({ streetView: null });
  }
}
