# Proposed GATT profile — not tested on physical hardware

The web application is written against a TrackerAdapter interface. The simulation and hardware adapters implement the same connect/disconnect/ring/state contract. Firmware is not yet implemented. The real adapter is an experimental integration path, not a verified device.

## Firmware contract

| Attribute | UUID | Behavior |
|---|---|---|
| Tracker service | e87b1000-7aa8-4c12-a9c7-1545df7b7d01 | Advertise this service UUID |
| Ring control | e87b1001-7aa8-4c12-a9c7-1545df7b7d01 | Write with response; one byte: 01=on, 00=off |
| Battery service | 180F (optional) | Standard battery service |
| Battery level | 2A19 (optional) | Read: one unsigned byte, 0–100 |

The device should stop sounding after 10 seconds **in firmware**, and stop on GATT disconnect. Define a safe hardware current budget and verify buzzer driver compatibility before wiring any prototype. The browser also sends a stop after 10 seconds, but a suspended/reloaded tab may not deliver this command. Add authorization/bonding and evaluate privacy/security before production; prototype profile has no app-level authentication.

## Browser limitations
- A supported Web Bluetooth browser with a secure origin (HTTPS or localhost) is required. iOS Safari is not supported by this adapter; native app development is a later phase.
- The user must initiate the browser device picker. The actual sticker must advertise the service.
- GATT connection status is not a calibrated distance measurement. Browser hardware mode reports distance unknown, never a mock reading. Native RSSI collection and calibration is a later milestone.
- Optional battery characteristic is read once at connect; not a continuous measurement.
- Actual location is an explicit user-permitted phone position recorded while connected, not GPS on the sticker. No background collection, no cloud transfer.
- Disconnect alerts only appear while application is running; browser suspension is not reliable.
- No device discovery in the background, Apple Find My network access or crowdsourced location.

## Hardware bring-up checklist
1. Start with a battery-powered BLE development kit on a bench. Implement advertising and custom GATT profile.
2. Verify discovery, write-with-response, ring timeout and disconnection using a BLE test application.
3. Confirm the browser pairs, reads the optional battery level and rings.
4. Measure current draw, enclosure dimensions, thermal conditions and audibility. Check safe enclosure separation from the host device and adhesive compatibility.
5. Validate connection loss and security, then select a custom PCB and power source. No physical dimensions, range or battery life have been validated by the software.
