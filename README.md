<h1 align="center">LG Web App Controller</h1>

<p align="center">
  <strong>100% vanilla, zero-build Web Components phone controller for <a href="https://github.com/yashrajbharti/lg-web-3d">LG Web 3D</a></strong><br/>
  Exact <a href="https://github.com/yashrajbharti/lg-web">yashrajbharti/lg-web</a> Material 3 Dark UI · No Vite · No build step · Zero SSH · QR Connect · Live Leaflet Map · Voice · KML &amp; 360° Orbit
</p>

---

## Pages (Swipeable Horizontal Scroll-Snap + Bottom M3 Tabs)
1. **Home (`<home-page>`)** — Iconic 4-color `LG webapp` SVG hero, live `Status:` assist chip (`Connected (N Screens)`), elevated `Send KML` button (upload `.kml` or quick sample tours including **VIT Pune LG Lab**), and quick `360° Orbit` / `VIT Pune` chips.
2. **Voice (`<google-voice>`)** — 4-color Google Microphone button with Web Speech API listening ripple, natural voice commands (*"Fly to VIT Pune"*, *"Orbit the Earth"*, *"Send KML"*, *"Clean KML"*, *"Switch to Mars"*), and the 4-color glowing bottom bar.
3. **Maps (`<interactive-map>`)** — Full-bleed interactive Leaflet map with live 60 FPS pan/zoom/tap sync to all connected Chrome screens of `lg-web-3d`, offline search, clickable LG Hubs + La Palma polygon, `360° Orbit`, and `3D/2D` tilt toggle.
4. **Tools (`<lg-tools>`)** — Large hue-tinted Material 3 tonal pill buttons (**Clean Logo**, **Clean KML**, **Relaunch LG**, **360° Orbit**, **Show Logo**, **Clean All** with confirmation dialogs) plus Earth / Moon / Mars & Flat Wall / Curved LG switches.
5. **Settings (`<lg-settings>`)** — Live status chip, full-width **`Scan QR to Connect`** camera scanner (scans `lg-web-3d`'s Rig API QR code directly!), `OR` divider, clean outlined **Rig Server URL** + **Sync Channel** inputs, and **`Connect to LG`**.

---

## Quick Start (Zero Build!)

### 1. Start Your LG Web Rig (`lg-web-3d`)
```bash
npm run build && npm run server
# Optional public HTTPS URL for phones anywhere:
ngrok http 3000
```
Open **Rig API** on your rig to display the **Phone Controller QR Code**.

### 2. Run or Host This Controller
Zero `npm install`, zero Vite — just serve static files or enable **GitHub Pages** directly on `main` (`/ (root)`):
```bash
python3 -m http.server 8090
# Open http://127.0.0.1:8090/
```
Or pass the rig URL directly via query string:
```text
https://your-username.github.io/lg-web-controller/?rig=https://xxxx.ngrok-free.app&channel=panoglobe-sync-v1
```

## License
MIT License — built for the Liquid Galaxy community.
