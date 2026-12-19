/**
 * Zero-dependency Phone Camera QR Scanner using native `BarcodeDetector`
 * (Chrome Android, Edge, macOS Chrome) with clean fallback for pasted JSON/URLs.
 */

export function parseConnectPayload(rawText) {
  const s = String(rawText || '').trim();
  if (!s) return null;

  // 1. JSON payload from LG Web Rig API QR (`{"url":"...","channel":"..."}` or legacy lg-web QR)
  if (s.startsWith('{')) {
    try {
      const obj = JSON.parse(s);
      const url = obj.url || obj.server || (obj.ip ? `http://${obj.ip}:${obj.port || 3000}` : '');
      if (url) {
        return {
          url: String(url).trim(),
          channel: String(obj.channel || 'panoglobe-sync-v1').trim(),
        };
      }
    } catch {
      // Fall through to URL parser
    }
  }

  // 2. Direct URL (optionally with ?channel=...)
  if (/^https?:\/\//i.test(s)) {
    try {
      const u = new URL(s);
      const channel = u.searchParams.get('channel') || 'panoglobe-sync-v1';
      return { url: u.origin, channel };
    } catch {
      return { url: s, channel: 'panoglobe-sync-v1' };
    }
  }

  return null;
}

export class CameraQrScanner {
  constructor(videoEl, { onDetect, onError } = {}) {
    this.videoEl = videoEl;
    this.onDetect = onDetect;
    this.onError = onError;
    this._stream = null;
    this._raf = null;
    this._active = false;
    this._detector = null;
  }

  static isSupported() {
    return (
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof window !== 'undefined' &&
      'BarcodeDetector' in window
    );
  }

  async start() {
    if (this._active) return true;
    if (!navigator.mediaDevices?.getUserMedia) {
      this.onError?.('Camera unavailable in this browser (HTTPS required on phones). Paste the QR JSON or Rig URL instead.');
      return false;
    }
    if (!('BarcodeDetector' in window)) {
      this.onError?.('Live QR scanning requires Chrome on Android/Desktop. On Safari/iOS, scan with your phone camera or paste the URL below.');
      return false;
    }

    try {
      this._detector = new window.BarcodeDetector({ formats: ['qr_code'] });
      this._stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      this.videoEl.srcObject = this._stream;
      await this.videoEl.play();
      this._active = true;
      this._loop();
      return true;
    } catch (err) {
      this.stop();
      this.onError?.(err?.message || 'Camera permission denied — paste the Rig URL manually.');
      return false;
    }
  }

  async _loop() {
    if (!this._active) return;
    try {
      if (this.videoEl.readyState >= 2) {
        const codes = await this._detector.detect(this.videoEl);
        for (const c of codes) {
          const parsed = parseConnectPayload(c.rawValue);
          if (parsed) {
            this.stop();
            this.onDetect?.(parsed, c.rawValue);
            return;
          }
        }
      }
    } catch {
      // Keep scanning
    }
    this._raf = requestAnimationFrame(() => this._loop());
  }

  stop() {
    this._active = false;
    if (this._raf) {
      cancelAnimationFrame(this._raf);
      this._raf = null;
    }
    if (this._stream) {
      this._stream.getTracks().forEach((t) => t.stop());
      this._stream = null;
    }
    if (this.videoEl) {
      this.videoEl.srcObject = null;
    }
  }
}
