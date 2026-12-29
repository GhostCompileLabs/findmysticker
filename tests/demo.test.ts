import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reading,distance,spots,START,HALLWAY,canWalk,route,chooseSpot,canRecover,movePlayer} from '../src/demoEngine';
test('distance and obstruction penalize signal without changing distance',()=>{const t=spots[0].position;assert.equal(reading(START,t,82).meters,distance(START,t));assert.ok(reading(START,t,82).loss>=13);assert.ok(reading(spots[0].approach,t,82).rssi>reading(START,t,82).rssi)});
test('separation through hallway loses connection and return reconnects',()=>{for(const s of spots){assert.equal(reading(HALLWAY,s.position,82).connected,false);assert.equal(reading(s.approach,s.position,82).connected,true);assert.equal(reading(s.approach,s.position,0).connected,false)}});
test('hiding rotates between locations deterministically',()=>{assert.equal(chooseSpot(-1,()=>0),0);assert.equal(chooseSpot(0,()=>0),1);assert.equal(chooseSpot(1,()=>.9),3)});
test('click-to-move finds accessible paths for every location',()=>{for(const [i,s] of spots.entries()){const path=route(START,s.approach);assert.ok(path.length);assert.ok(path.every(canWalk));assert.ok(canRecover(path.at(-1)!,i));assert.ok(path.every((p,j)=>j===0||distance(path[j-1],p)===.5))}});
test('player cannot step into furniture or outside room',()=>{assert.deepEqual(movePlayer([-2.9,-1.5],0,-1),[-2.9,-1.5]);assert.deepEqual(movePlayer([4.8,3.8],2,2),[4.8,3.8])});
