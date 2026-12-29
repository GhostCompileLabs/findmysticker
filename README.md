# FindMySticker

Private proof-of-concept for a compact adhesive BLE item tracker. React + TypeScript + Vite. The simulator works without buying hardware; the real GATT adapter is experimental and requires compatible firmware.

## Run on a Mac

Requires Node.js 22+ and npm.

```sh
npm ci
npm test
npm run dev
```

Open the localhost address printed by Vite. For production: `npm run build`, then `npm run preview`.

## Interactive demo
1. Select Simulator and click Pair sticker. Connection and a fictional position appear.
2. Click Ring sticker to hear a short repeating diagnostic beep through the browser. It auto-stops after 10 seconds; stop manually at any point.
3. Drag distance to 20 m or beyond (or Walk away). The virtual tracker disconnects, the ring stops, a separation alert appears, and the last connected location is retained.
4. Return nearby to reconnect. Adjust battery or select Low battery, then set it to 0 to simulate power loss. Recharge to reconnect.
5. Toggle separation alerts to suppress the on-screen banner. Reset returns the simulator to initial state.
6. Hardware opens a separate, non-simulated experimental mode. See [BLE protocol](docs/BLE-PROTOCOL.md).

Distance is a model, not measured RSSI. The 20 m threshold is illustrative. Battery declines by one percentage point every 30 seconds while connected for demonstration, not battery-life prediction. Location is fictional and the map is an illustration. No backend, location transmissions, persistence, background alerts or OS-level pairing emulation. Data resets when the page reloads. Sound requires browser audio support and user interaction.

## Project layout
- `src/tracker.ts` — typed adapter interface, simulator and deterministic state transitions
- `src/hardware.ts` — proposed Web Bluetooth GATT adapter
- `src/audio.ts` — diagnostic ring
- `src/main.tsx` — mobile-first dashboard
- `tests/` — behavior tests
- `docs/BLE-PROTOCOL.md` — firmware contract and limitations
- `.github/workflows/` — CI and manual-only Pages configuration

## GitHub: keep private

Prepared for GhostCompileLabs/findmysticker. No repository is created or site published by these files. After reviewing and extracting the archive, run from the project directory:

```sh
gh auth login
gh api user --jq .login
git init -b main
git add .
git commit -m "Build private FindMySticker prototype"
gh repo create GhostCompileLabs/findmysticker --private --source=. --remote=origin --push
gh repo view GhostCompileLabs/findmysticker --json visibility,url
```

Confirm account and PRIVATE visibility. If the repo already exists, stop and inspect it before pushing. Do not add a public license without the owner's approval. Private repository access is not a substitute for legal advice or patent protection.

## GitHub Pages (do not enable until explicitly approved)

Pages is not automatically deployed. The deployment workflow runs manually only, with confirmation input `PUBLISH`. GitHub Pages availability and site visibility depend on plan and repository settings; a private repo does not necessarily imply private Pages access. Only after the owner explicitly approves public exposure, configure Settings > Pages > GitHub Actions, review visibility, and dispatch the Pages workflow. CI is independent and builds/tests on pushes and pull requests without publishing.

## Status

Simulation is the software MVP, not a validated physical tracker. Native mobile background Bluetooth, enclosure, adhesive, acoustics, battery, manufacturing and firmware remain engineering work.

## Standalone demo and browser checks

```sh
npm run demo
# Open dist/demo.html in your browser; no dev server needed for simulation.
npx playwright install chromium
npm run test:e2e
```

The Playwright suite exercises the mobile-sized dashboard and hardware-mode boundary. A compatible Chromium executable may be supplied through CHROMIUM_PATH. Physical hardware remains untested.

## Verification for this delivery
- TypeScript + production Vite build: passed.
- Node test suite: 9 passed (including mocked GATT ring bytes and disconnection).
- Playwright: 2 passed in headless Chromium at 390 px viewport.
- Desktop 1024 px and mobile 390 px layouts visually reviewed.
- Physical tracker integration and audible volume on external hardware were not validated. Browser test checks the ring UI and audio API path; it does not acoustically measure the beep.
