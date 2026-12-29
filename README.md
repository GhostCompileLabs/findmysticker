# Stikko (formerly FindMySticker)

Public proof-of-concept for a compact adhesive BLE item tracker. React + TypeScript + Vite, with Three.js / React Three Fiber for the virtual 3D product concept and recovery demo.

**Live prototype:** https://ghostcompilelabs.github.io/findmysticker/

## What to try
- Dashboard: virtual tracker, simulated connection, battery and ring.
- Find: illustrative proximity radar; readings are not real BLE precision ranging.
- Location: last connected event, not GPS tracking.
- Hardware concept: interactive exploded view of the proposed sticker.
- Lab: adjust distance, obstructions and battery; test simulated loss and reconnection.
- Live demo: attach Stikko to an object, hide it, navigate the room, ring and recover it. See [Live Demo](docs/LIVE-DEMO.md).
- Hardware mode: experimental Web Bluetooth adapter, requiring compatible firmware and a supported browser; see [BLE protocol](docs/BLE-PROTOCOL.md).

## Run locally
Requires Node.js 22+ and npm.
```sh
npm ci
npm test
npm run dev
```
For a production build, run `npm run build`. For a self-contained offline simulation, run `npm run demo` and open `dist/demo.html`.

## Verification
```sh
npm test
npm run build
node scripts/standalone.mjs
npx playwright install chromium
npm run test:e2e
```
Approved local Midnight Electric build: 15 unit tests and 6 Playwright browser tests passed. Desktop (1280 px) and mobile (390 px) views reviewed in dark and light themes. A Chromium executable may be supplied via `CHROMIUM_PATH`.

## Deployment
Repository: GhostCompileLabs/findmysticker. GitHub Pages deploys from the approved feature branch. The one-time Midnight Electric release requires the exact approved release commit message and the updated Peel logo. Future changes require the explicit `PUBLISH` input through the manual Pages workflow (or separately approved release). CI builds and tests without publishing.

## Limitations and rights
All demo measurements and tracking events are virtual. Physical Bluetooth hardware, battery life, acoustic output, enclosure and adhesive have not been validated. The 3D models are conceptual. The hardware adapter is experimental and separate from the demo.
Copyright © 2026 John Darby & Angelina Bruso. All rights reserved in original project material. See [NOTICE](public/NOTICE.txt) and third-party notices.
