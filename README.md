# LG Web 2.0

A vanilla web controller for [LG Web 3D](https://github.com/yashrajbharti/lg-web-3d) — control a multi-screen browser Liquid Galaxy rig from your phone over HTTP & WebSockets, with zero SSH and no build step.

## What It Does
- **Send KMLs** — Upload `.kml` files or launch 1-tap Earth, Moon, and Mars tours straight from Home.
- **Voice Control** — Speak or tap commands to fly to places, orbit planets or landmarks, send/clean KMLs, or switch planets.
- **Live Map Sync** — Pan, zoom, tap, or start 360° orbits on an interactive map synced in real time across all rig screens.
- **Rig Tools** — Switch between Earth, Moon, and Mars, show/clean logos, clear KMLs, relaunch, or reset all screens.
- **QR Pairing** — Scan the QR code from `lg-web-3d`'s **Rig API** panel (or enter a rig URL + sync channel) to connect instantly.

## Run
Serve locally or enable GitHub Pages on `main` (`/ (root)`):

```bash
python3 -m http.server 8090
```

Or open the hosted controller directly with your rig URL:

```text
https://yashrajbharti.github.io/lg-web-2.0/?rig=https://xxxx.ngrok-free.app&channel=panoglobe-sync-v1
```

## License
[MIT](LICENSE)
