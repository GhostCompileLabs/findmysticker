import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HardwareAdapter, SERVICE, RING } from '../src/hardware';
test('hardware adapter issues expected GATT ring bytes and detects loss',async()=>{
  const writes:number[]=[];
  const device = new EventTarget() as EventTarget & {name:string; gatt:any};
  device.name='Prototype sticker';
  const server = {
    connected:false,
    async connect(){this.connected=true;return this;},
    disconnect(){this.connected=false;device.dispatchEvent(new Event('gattserverdisconnected'));},
    async getPrimaryService(uuid:string){
      if(uuid==='battery_service') return {getCharacteristic: async()=>({readValue:async()=>new DataView(Uint8Array.from([77]).buffer)})};
      assert.equal(uuid,SERVICE);
      return {getCharacteristic:async (characteristic:string)=>{
        assert.equal(characteristic,RING);
        return {writeValueWithResponse:async (value:Uint8Array)=>writes.push(value[0])};
      }};
    }
  };
  device.gatt=server;
  const previous=Object.getOwnPropertyDescriptor(globalThis,'navigator');
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{bluetooth:{requestDevice:async (options:any)=>{assert.deepEqual(options.filters,[{services:[SERVICE]}]);return device;}}}});
  const adapter = new HardwareAdapter();
  try {
    await adapter.connect(); assert.equal(adapter.getState().connected,true); assert.equal(adapter.getState().battery,77);
    assert.equal(adapter.getState().distance,null); assert.equal(adapter.getState().lastSeen,null);
    await adapter.ring(true); await adapter.ring(false); assert.deepEqual(writes,[1,0]);
    server.disconnect(); assert.equal(adapter.getState().alert,true); assert.equal(adapter.getState().connected,false);
    await assert.rejects(adapter.ring(true)); await adapter.disconnect(); assert.equal(adapter.getState().alert,false);
  } finally {adapter.dispose();if(previous)Object.defineProperty(globalThis,'navigator',previous);else Reflect.deleteProperty(globalThis,'navigator');}
});
