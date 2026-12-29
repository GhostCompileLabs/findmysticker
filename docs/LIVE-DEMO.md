# Stikko Live Demo — Midnight Electric

This is the approved Midnight Electric prototype, including the interactive virtual recovery demo. No real tracking hardware is required.

## Run
Open the self-contained HTML in Chrome or another modern browser, then choose **Live demo**. Alternatively:
```sh
npm ci
npm run dev
npm test
npm run demo
CHROMIUM_PATH=/path/to/chromium npm run test:e2e
```
The standalone HTML includes JavaScript, CSS and fonts; no external resources are required. WebGL is needed for the rendered 3D scenes, with a fallback floor plan and accessible movement controls if unavailable. The existing hardware adapter remains available in Hardware mode (compatible browser and real firmware required).

## Demo
Select an object, drag the sticker token into the object studio or click Attach, continue and hide it. Move with WASD/arrows, a touch joystick, floor clicks or the named location buttons. Click furniture to inspect it. The signal uses geometric distances and an illustrative obstacle penalty, not real BLE RSSI measurements. Use the separation test to walk into a virtual hallway and reconnect upon re-entry, or use guided mode to walk toward the hidden item. Ringing uses distance-scaled Web Audio pulses, stops when disconnected or after 10 seconds, and does not require hardware. Recovery is enabled within 1.8 virtual meters. Replay displays the recorded route.

The demo has an independent simulation state to avoid accidentally sending commands to a real Bluetooth sticker. Dark/light theme, last-known location, existing laboratory controls, adapter and conceptual exploded hardware view are retained.

## Scope
One furnished living room with four hiding places and eight parametric objects (pen, generic vape, keys, wallet, earbuds case, remote, glasses case and USB drive). Designs are conceptual and not physically validated; sticker size/curvature and radio propagation are simplified. The camera uses React Three Fiber and Three.js; camera controls are implemented directly rather than adding Drei. Recovery is a virtual proximity interaction rather than physically picking up a 3D object. The current preview is not a deployable physical tracker.
