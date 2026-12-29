import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Simulator, initialState, pair, move, setBattery, ring, proximity, signal } from '../src/tracker';
test('pair captures a fictional location with a timestamp', () => {
  const s = pair(initialState(), 100);
  assert.equal(s.connected,true); assert.equal(s.paired,true); assert.equal(s.lastSeen?.timestamp,100); assert.equal(s.lastSeen?.simulated,true);
});
test('separation stops ring and preserves the last connected location', () => {
  const s = move(ring(pair(initialState(),100),true),20,200);
  assert.equal(s.connected,false); assert.equal(s.ringing,false); assert.equal(s.alert,true); assert.equal(s.lastSeen?.timestamp,100);
  assert.throws(()=>ring(s,true));
});
test('re-entering simulated range auto reconnects', () => {
  const s = move(move(pair(initialState(),100),25,200),2,300);
  assert.equal(s.connected,true); assert.equal(s.alert,false); assert.equal(s.lastSeen?.timestamp,300);
});
test('battery depletion disconnects and recharge restores connection if in range', () => {
  const s = setBattery(ring(pair(initialState(),100),true),0,200);
  assert.equal(s.connected,false); assert.equal(s.ringing,false); assert.equal(s.alert,true);
  assert.equal(setBattery(s,50,300).connected,true);
});
test('pairing outside range or without power does not connect', () => {
  assert.equal(pair(move(initialState(),30,0),1).connected,false);
  assert.equal(pair(setBattery(initialState(),0,0),1).connected,false);
});
test('distance and battery clamp to bounds', () => {
  assert.equal(move(initialState(),999,0).distance,30);
  assert.equal(move(initialState(),-8,0).distance,0.5);
  assert.equal(setBattery(initialState(),500,0).battery,100);
});
test('proximity labels and signal distinguish unknown and disconnected states', () => {
  assert.equal(proximity(2,true),'Very close'); assert.equal(proximity(6,true),'Nearby');
  assert.equal(proximity(15,true),'Far away'); assert.equal(proximity(null,true),'Connected');
  assert.equal(signal(null,true),0); assert.equal(signal(1,false),0);
});
test('adapter subscriptions, dismiss, manual unpair and reset', async () => {
  const sim = new Simulator(); let calls=0; const unsubscribe = sim.subscribe(()=>calls++);
  await sim.connect(); await sim.ring(true); sim.move(25); assert.equal(sim.getState().alert,true);
  sim.clearAlert(); assert.equal(sim.getState().alert,false); await sim.disconnect();
  assert.equal(sim.getState().paired,false); sim.move(1); assert.equal(sim.getState().connected,false);
  sim.reset(); assert.deepEqual(sim.getState(),initialState()); assert.equal(calls,7);
  unsubscribe(); sim.move(5); assert.equal(calls,7);
});
test('obstruction can disconnect without changing actual simulated distance',async()=>{
 const sim=new Simulator();await sim.connect();sim.move(15);assert.equal(sim.getState().connected,true);
 sim.setObstruction(1);assert.equal(sim.getState().distance,15);assert.equal(sim.getState().connected,false);
 assert.equal(sim.getState().alert,true);sim.setObstruction(0);assert.equal(sim.getState().connected,true);
 assert.equal(sim.getState().lastSeen?.lat,null);assert.equal(sim.getState().lastSeen?.lon,null);
});
