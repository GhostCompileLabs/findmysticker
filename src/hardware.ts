import { initialState, type TrackerAdapter, type TrackerState, type Location } from './tracker';
// Small Web Bluetooth structural types; no browser API is assumed to exist.
type Characteristic = { readValue(): Promise<DataView>; writeValueWithResponse(value: Uint8Array): Promise<void> };
type Service = { getCharacteristic(uuid: string): Promise<Characteristic> };
type Server = { connected: boolean; connect(): Promise<Server>; disconnect(): void; getPrimaryService(uuid: string): Promise<Service> };
type Device = EventTarget & { name?: string; gatt?: Server };
type Bluetooth = { requestDevice(options: {filters: {services: string[]}[]; optionalServices: string[]}): Promise<Device> };
export const SERVICE = 'e87b1000-7aa8-4c12-a9c7-1545df7b7d01';
export const RING = 'e87b1001-7aa8-4c12-a9c7-1545df7b7d01';
export const hasBluetooth = () => typeof navigator !== 'undefined' && !!(navigator as Navigator & {bluetooth?: Bluetooth}).bluetooth;
export class HardwareAdapter implements TrackerAdapter {
  readonly mode = 'hardware' as const;
  private state: TrackerState = { ...initialState(), distance: null, battery: null, lastSeen: null };
  private listeners = new Set<(state: TrackerState) => void>();
  private device?: Device;
  private characteristic?: Characteristic;
  private intentional = false;
  private generation = 0;
  getState = () => this.state;
  subscribe = (listener: (state: TrackerState) => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };
  private update(patch: Partial<TrackerState>) { this.state = { ...this.state, ...patch }; this.listeners.forEach(fn => fn(this.state)); }
  private lost = () => { this.characteristic = undefined; this.update({ connected: false, ringing: false, alert: !this.intentional }); };
  connect = async () => {
    const bluetooth = (navigator as Navigator & { bluetooth?: Bluetooth }).bluetooth;
    if (!bluetooth) throw new Error('Web Bluetooth is unavailable. Try a supported Chromium browser over HTTPS or localhost.');
    const token = ++this.generation;
    const device = await bluetooth.requestDevice({ filters: [{ services: [SERVICE] }], optionalServices: ['battery_service'] });
    if (token !== this.generation) return;
    this.intentional = false;
    this.device = device; device.addEventListener('gattserverdisconnected', this.lost);
    try {
      const server = await device.gatt?.connect();
      if (!server) throw new Error('Tracker has no GATT server.');
      const service = await server.getPrimaryService(SERVICE);
      const characteristic = await service.getCharacteristic(RING);
      let battery: number | null = null;
      try { const batteryService = await server.getPrimaryService('battery_service'); const value = await (await batteryService.getCharacteristic('battery_level')).readValue(); battery = Math.min(100, value.getUint8(0)); } catch { /* optional */ }
      if (token !== this.generation || !server.connected) { server.disconnect(); throw new Error('Connection ended. Try pairing again.'); }
      this.characteristic = characteristic;
      this.update({ paired: true, connected: true, ringing: false, alert: false, battery, name: device.name || 'BLE sticker' });
    } catch (error) { this.intentional = true; device.removeEventListener('gattserverdisconnected', this.lost); device.gatt?.disconnect(); this.device = undefined; throw error; }
  };
  disconnect = async () => {
    ++this.generation;
    this.intentional = true;
    if (this.state.ringing) { try { await this.ring(false); } catch { /* firmware must time out */ } }
    this.device?.removeEventListener('gattserverdisconnected', this.lost);
    this.device?.gatt?.disconnect(); this.device = undefined; this.characteristic = undefined;
    this.update({ paired: false, connected: false, ringing: false, alert: false });
  };
  ring = async (enabled: boolean) => {
    if (!this.state.connected || !this.characteristic) throw new Error('Connect to the sticker first.');
    await this.characteristic.writeValueWithResponse(new Uint8Array([enabled ? 1 : 0]));
    if (this.state.connected) this.update({ ringing: enabled });
  };
  rememberLocation = async () => {
    if (!this.state.connected) throw new Error('Connect before recording a location.');
    if (!navigator.geolocation) throw new Error('Geolocation unavailable.');
    const position = await new Promise<GeolocationPosition>((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000, maximumAge: 0 }));
    if (!this.state.connected) throw new Error('Tracker disconnected before the location was recorded.');
    const location: Location = { label: 'Phone location when connected', lat: position.coords.latitude, lon: position.coords.longitude, timestamp: position.timestamp, simulated: false };
    this.update({ lastSeen: location });
  };
  clearAlert = () => this.update({ alert: false });
  dispose = () => { void this.disconnect(); this.listeners.clear(); };
}
