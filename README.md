<h1 align="center">LG Web 2.0</h1>

<p align="center">
  <strong>100% vanilla, zero-build Web Components phone controller for <a href="https://github.com/yashrajbharti/lg-web-3d">LG Web 3D</a></strong><br/>
  Exact <a href="https://github.com/yashrajbharti/lg-web">yashrajbharti/lg-web</a> Material 3 Dark UI · No Vite · No build step · Zero SSH · QR Scanner · Live Leaflet Map · Voice · KML &amp; 360° Orbit
</p>

---

## Pages (Swipeable Horizontal Scroll-Snap + Bottom M3 Tabs)
1. **Home (`<home-page>`)** — Google-style mesh gradient `LG web 2.0` SVG hero, live `Status:` assist chip (`Connected (N Screens)`), flat Material 3 Expressive **`Upload KML`** button, and direct 1-tap KML tour pills (**LG Global Hubs**, **La Palma Volcano**, **Lunar Missions**, **Mars Rovers**).
2. **Voice (`<google-voice>`)** — Gradient Google Microphone button with Web Speech API listening ripple, planet- & place-aware natural voice commands (*"Fly to VIT Pune"*, *"Orbit the Earth"*, *"Orbit Mars"*, *"Stop orbit"*, *"Send KML"*, *"Clean KML"*, *"Switch to Mars"*), and the animated 4-color glowing bottom voice bar.
3. **Maps (`<interactive-map>`)** — Full-bleed OpenStreetMap Leaflet map zoomed onto **La Palma** (Cumbre Vieja / Tajogaite lava flow, track, and observatory overlays + live rig KML mirroring) with 60 FPS pan/zoom/tap sync to all connected Chrome screens of `lg-web-3d` and a single expressive `360° Orbit` FAB.
4. **Tools (`<lg-tools>`)** — Large hue-tinted Material 3 Expressive tonal pill buttons (**Clean Logo**, **Clean KML**, **Relaunch LG**, **360° Orbit**, **Show Logo**, **Clean All** with confirmation dialog) plus large **Earth / Moon / Mars** planet switcher buttons.
5. **Settings (`<lg-settings>`)** — Live status chip, full-width **`Scan QR to Connect`** fullscreen camera scanner with 2-color Google corner brackets & sweeping scan line (scans `lg-web-3d`'s Rig API QR code directly!), `OR` divider, clean outlined **Rig Server URL** + **Sync Channel** inputs, **`Connect to LG`**, and live REST/WS/Screens status chips.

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
Or open the hosted GitHub Pages app with your rig URL in the query string:
```text
https://yashrajbharti.github.io/lg-web-2.0/?rig=https://xxxx.ngrok-free.app&channel=panoglobe-sync-v1
```

## License
MIT License — built for the Liquid Galaxy community.
