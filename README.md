<p align="center">
  <img src="./icons/lgweb-logo.svg" alt="LG Web Controller" width="68" height="68" />
</p>

<h1 align="center">LG Web Controller</h1>

<p align="center">
  <strong>Zero-build, 100% vanilla Web Components phone controller for <a href="https://github.com/yashrajbharti/lg-web-3d">LG Web 3D</a>.</strong><br/>
  No Vite · No build step · No <code>node_modules</code> · Zero SSH · QR Connect · 60 FPS Touchpad · Voice · KML &amp; 360° Orbit
</p>

---

## Features
- **100% Vanilla & Zero-Build**: Pure HTML5, CSS3, native ES Modules, and native Web Components (`<lg-home-view>`, `<lg-steer-view>`, `<lg-kml-view>`, `<lg-voice-view>`, `<lg-tools-view>`, `<lg-connect-view>`). Deploy directly to GitHub Pages from `main` with no CI build needed!
- **Dual-Channel Rig Sync (Zero SSH)**:
  - **REST API (`/api/lg-connection/*`)**: Drop-in compatible with `lg-web-3d` (includes `ngrok-skip-browser-warning: true` header for seamless free `ngrok` HTTPS tunnels).
  - **60 FPS WebSocket (`/lgws` as `role: "controller"`)**: Live multi-touch globe trackpad, pinch zoom, 3D pitch & heading sliders, planet/theme/layer switching, Street View look-around, and live rig telemetry — without ever being counted as a display screen.
- **1-Scan QR Code Connect**: Scan the styled QR code right out of `lg-web-3d`'s **Rig API** dialog (or paste your `ngrok` HTTPS / LAN URL).
- **Earth, Moon & Mars + KML 360° Orbit + Voice**: Fly to **VIT Pune LG Lab**, Lleida HQ, Tokyo, Apollo 11, Olympus Mons, upload `.kml` files from your phone, run synced 360° orbits, and speak hands-free commands via the Web Speech API.

---

## Quick Start

### 1. Start Your LG Web Rig (`lg-web-3d`)
On your computer running the 3 Chrome tabs:
```bash
# Production rig server (recommended for phones & ngrok):
npm run build && npm run server
# Optional public HTTPS URL for phones anywhere:
ngrok http 3000
```
Open **Rig API** on your rig to display the **Phone Controller QR Code** (paste your `https://xxxx.ngrok-free.app` URL into the QR box).

### 2. Open the Phone Controller
Because there is **no build step**, serve this folder with any static server — or enable **GitHub Pages** directly from the `main` branch (`/ (root)`):

```bash
# Locally with Python (zero npm packages required):
python3 -m http.server 8090
# Open http://127.0.0.1:8090/
```

Or connect via URL parameters directly:
```text
https://your-username.github.io/lg-web-controller/?rig=https://xxxx.ngrok-free.app&channel=panoglobe-sync-v1
```

> **Mixed-Content Note:** When hosting the controller on HTTPS (like GitHub Pages), connect to your rig through an **`https://` ngrok URL** so mobile browsers allow both REST and `wss://` WebSocket connections.

---

## License

MIT License — built for the Liquid Galaxy community.
