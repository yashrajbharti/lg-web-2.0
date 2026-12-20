/**
 * Original `yashrajbharti/lg-web` style QR Scanner powered by Nimiq `qr-scanner`
 * (zero-build ESM CDN, works across iOS Safari, Android Chrome, and Desktop with the
 * signature animated 4-corner `.scan-region-highlight-svg` reticle!), with automatic
 * fallback to native `BarcodeDetector` when offline.
 */

let qrScannerLibPromise = null;

async function loadNimiqQrScanner() {
  if (!qrScannerLibPromise) {
    qrScannerLibPromise = import('https://unpkg.com/qr-scanner@1.4.2/qr-scanner.min.js')
      .then((mod) => mod.default || mod)
      .catch(() => null);
  }
  return qrScannerLibPromise;
}

const SHORT_PREFIXES = {
  ng: '.ngrok-free.app',
  nd: '.ngrok-free.dev',
  na: '.ngrok.app',
  ni: '.ngrok.io',
  cf: '.trycloudflare.com',
  h: '',
};

export function parseConnectPayload(rawText) {
  const s = String(rawText || '').trim();
  if (!s) return null;

  // 1. Ultra-compact LG Earth QR shorthand (`ng:<sub1>`, `nd:<sub1>`, `cf:<sub1>`, `h:<host>`, optional `|<channel>`)
  const shortMatch = s.match(/^(ng|nd|na|ni|cf|h):([^|\s]+)(?:\|(.+))?$/i);
  if (shortMatch) {
    const key = shortMatch[1].toLowerCase();
    const hostPart = shortMatch[2].trim();
    const channel = (shortMatch[3] || 'panoglobe-sync-v1').trim();
    const suffix = SHORT_PREFIXES[key] ?? '';
    return { url: `https://${hostPart}${suffix}`, channel };
  }

  // 2. JSON payload from LG Earth Rig API QR (`{"url":"...","channel":"..."}` or legacy lg-web QR)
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
      // Fall through to URL check
    }
  }

  // 3. Direct URL (optionally with ?channel=... or ?rig=...)
  if (/^https?:\/\//i.test(s)) {
    try {
      const u = new URL(s);
      const rigParam = u.searchParams.get('rig') || u.searchParams.get('url');
      const channel = u.searchParams.get('channel') || 'panoglobe-sync-v1';
      return { url: rigParam ? new URL(rigParam).origin : u.origin, channel };
    } catch {
      return { url: s, channel: 'panoglobe-sync-v1' };
    }
  }

  return null;
}

export class CameraQrScanner {
  constructor(videoEl, { overlayEl = null, fallbackFrameEl = null, onDetect, onError } = {}) {
    this.videoEl = videoEl;
    this.overlayEl = overlayEl;
    this.fallbackFrameEl = fallbackFrameEl;
    this.onDetect = onDetect;
    this.onError = onError;

    this._nimiq = null;
    this._stream = null;
    this._raf = null;
    this._active = false;
    this._detector = null;
  }

  async start() {
    if (this._active) return true;
    if (!navigator.mediaDevices?.getUserMedia) {
      this.onError?.('Camera unavailable (HTTPS required on phones). Paste the Rig URL or QR JSON below.');
      return false;
    }

    // 1. Primary: Original lg-web Nimiq `QrScanner` (works on iOS Safari + Android Chrome + animated corner SVG!)
    const QrScanner = await loadNimiqQrScanner();
    if (QrScanner) {
      try {
        if (this.fallbackFrameEl) this.fallbackFrameEl.style.display = 'none';
        const scanner = new QrScanner(
          this.videoEl,
          (result) => {
            const raw = typeof result === 'string' ? result : result?.data;
            const parsed = parseConnectPayload(raw);
            if (parsed) {
              this.stop();
              this.onDetect?.(parsed, raw);
            }
          },
          {
            preferredCamera: 'environment',
            highlightScanRegion: false,
            highlightCodeOutline: false,
            returnDetailedScanResult: true,
            maxScansPerSecond: 15,
            calculateScanRegion: (video) => {
              const smallest = Math.min(video.videoWidth || 640, video.videoHeight || 640);
              const size = Math.round(smallest * 0.72);
              return {
                x: Math.round(((video.videoWidth || 640) - size) / 2),
                y: Math.round(((video.videoHeight || 640) - size) / 2),
                width: size,
                height: size,
                downScaledWidth: 560,
                downScaledHeight: 560,
              };
            },
          }
        );
        scanner.setInversionMode('both');
        this._nimiq = scanner;
        await scanner.start();
        this._active = true;
        return true;
      } catch (err) {
        this.stop();
        // If camera permission was explicitly denied, report cleanly rather than retrying
        if (String(err?.name || err).toLowerCase().includes('notallowed')) {
          this.onError?.('Camera permission denied — allow camera access or paste the Rig URL below.');
          return false;
        }
      }
    }

    // 2. Offline Fallback: Native Chrome `BarcodeDetector` + matching 4-corner SVG bracket overlay
    if (!('BarcodeDetector' in window)) {
      this.onError?.('Could not load QR scanner offline. Paste the Rig URL or copied QR JSON below.');
      return false;
    }

    try {
      if (this.fallbackFrameEl) this.fallbackFrameEl.style.display = 'block';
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
    if (this._nimiq) {
      try {
        this._nimiq.stop();
        this._nimiq.destroy();
      } catch {
        // Ignore
      }
      this._nimiq = null;
    }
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
    // Remove any scan-region overlay node injected by qr-scanner
    this.overlayEl?.querySelectorAll('.scan-region-highlight').forEach((n) => n.remove());
  }
}
