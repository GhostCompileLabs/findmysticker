export type Mode = 'simulation' | 'hardware';
export type Location = { label: string; lat: number; lon: number; timestamp: number; simulated: boolean };
export type TrackerState = {
  paired: boolean; connected: boolean; ringing: boolean; distance: number | null;
  battery: number | null; lastSeen: Location | null; alert: boolean; name: string;
};
export const RANGE = 20;
export const DEMO_LOCATION = { label: 'Desk • demo location', lat: 37.0000, lon: -122.0000, simulated: true };
export const initialState = (): TrackerState => ({
  paired: false, connected: false, ringing: false, distance: 2, battery: 86,
  lastSeen: null, alert: false, name: 'My Sticker'
});
export const proximity = (distance: number | null, connected: boolean) =>
  !connected ? 'Out of range' : distance === null ? 'Connected' : distance <= 3 ? 'Very close' : distance <= 8 ? 'Nearby' : 'Far away';
export const signal = (distance: number | null, connected: boolean) =>
  !connected || distance === null ? 0 : Math.max(1, Math.round(5 * (1 - distance / RANGE)));
export const demoFix = (now: number): Location => ({ ...DEMO_LOCATION, timestamp: now });
export function pair(state: TrackerState, now: number): TrackerState {
  const connected = (state.distance ?? 0) < RANGE && (state.battery ?? 0) > 0;
  return { ...state, paired: true, connected, alert: false, lastSeen: connected ? demoFix(now) : state.lastSeen };
}
export function move(state: TrackerState, distance: number, now: number): TrackerState {
  const d = Math.max(0.5, Math.min(30, distance));
  const connected = state.paired && d < RANGE && (state.battery ?? 0) > 0;
  return { ...state, distance: d, connected, ringing: connected && state.ringing,
    alert: connected ? false : state.alert || (state.connected && !connected),
    lastSeen: connected ? demoFix(now) : state.lastSeen };
}
export function setBattery(state: TrackerState, level: number, now: number): TrackerState {
  return move({ ...state, battery: Math.max(0, Math.min(100, level)) }, state.distance ?? 2, now);
}
export function ring(state: TrackerState, enabled: boolean): TrackerState {
  if (enabled && !state.connected) throw new Error('Connect to the sticker before ringing.');
  return { ...state, ringing: enabled };
}
export interface TrackerAdapter {
  readonly mode: Mode;
  getState(): TrackerState;
  subscribe(listener: (state: TrackerState) => void): () => void;
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  ring(enabled: boolean): Promise<void>;
  clearAlert(): void;
  dispose(): void;
}
export class Simulator implements TrackerAdapter {
  readonly mode = 'simulation' as const;
  private state = initialState();
  private listeners = new Set<(state: TrackerState) => void>();
  getState = () => this.state;
  subscribe = (listener: (state: TrackerState) => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };
  private update(state: TrackerState) { this.state = state; this.listeners.forEach(fn => fn(state)); }
  connect = async () => { this.update(pair(this.state, Date.now())); };
  disconnect = async () => { this.update({ ...this.state, paired: false, connected: false, ringing: false, alert: false }); };
  ring = async (enabled: boolean) => { this.update(ring(this.state, enabled)); };
  move = (d: number) => this.update(move(this.state, d, Date.now()));
  setBattery = (level: number) => this.update(setBattery(this.state, level, Date.now()));
  clearAlert = () => this.update({ ...this.state, alert: false });
  reset = () => this.update(initialState());
  dispose = () => this.listeners.clear();
}
