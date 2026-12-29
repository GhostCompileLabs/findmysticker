import React, { useMemo, useRef, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useReducedMotion } from 'motion/react';

export const layers = [
  {name:'Top shell',detail:'A thin, tactile enclosure protects the electronics. Material and thickness are design targets.',color:'#FFD83D'},
  {name:'Buzzer',detail:'A compact acoustic transducer would make the sticker audible during a ring command.',color:'#9AA8B9'},
  {name:'Antenna',detail:'A BLE antenna needs a clear radio path and careful placement away from the battery.',color:'#C1A66B'},
  {name:'BLE chip',detail:'A low-power controller handles Bluetooth communication and the ring instruction.',color:'#20344E'},
  {name:'Thin battery',detail:'A proposed slim cell powers the device. Capacity and runtime are not yet validated.',color:'#BCC7D3'},
  {name:'Adhesive layer',detail:'A peel-and-stick backing is intended to attach to everyday objects.',color:'#D8D2C1'},
];
function roundedShape(w:number,h:number,r:number) {
  const s=new THREE.Shape(); const x=-w/2,y=-h/2;
  s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s;
}
function Plate({w=2.25,h=3.05,depth=.075,r=.36,color,z=0,metal=0,highlight=false,click}:{w?:number;h?:number;depth?:number;r?:number;color:string;z?:number;metal?:number;highlight?:boolean;click?:()=>void}) {
  const shape=useMemo(()=>roundedShape(w,h,r),[w,h,r]); const opts=useMemo(()=>({depth,bevelEnabled:true,bevelThickness:.035,bevelSize:.035,bevelSegments:3,curveSegments:32,steps:1}),[depth]);
  return <mesh position={[0,0,z]} castShadow receiveShadow onClick={click?e=>{e.stopPropagation();click();}:undefined}>
    <extrudeGeometry args={[shape,opts]}/><meshStandardMaterial color={color} roughness={metal?.36:.63} metalness={metal} emissive={highlight?'#82CFFF':'#000'} emissiveIntensity={highlight?.14:0}/>
  </mesh>;
}
function Label({z}:{z:number}) {
 const texture=useMemo(()=>{const c=document.createElement('canvas');c.width=512;c.height=680;const ctx=c.getContext('2d')!;ctx.clearRect(0,0,512,680);
 ctx.strokeStyle='#101B30';ctx.lineWidth=12;ctx.lineCap='round';
 for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(256,248,31+i*25,Math.PI*1.20,Math.PI*1.80);ctx.stroke();}
 ctx.fillStyle='#101B30';ctx.beginPath();ctx.arc(256,248,9,0,Math.PI*2);ctx.fill();
 ctx.font='bold 30px Manrope, Arial';ctx.textAlign='center';ctx.fillText('stikko.',256,370);
 ctx.fillStyle='#30445E';for(let i=0;i<5;i++){ctx.beginPath();ctx.arc(216+i*20,522,4.8,0,Math.PI*2);ctx.fill();}
 ctx.font='15px Arial';ctx.fillText('CONCEPT  /  01',256,590); const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;},[]);
 return <mesh position={[0,0,z]}><planeGeometry args={[2.13,2.92]}/><meshBasicMaterial map={texture} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-1}/></mesh>;
}
function CameraFit({exploded}:{exploded:boolean}) {
 const {camera,size,invalidate}=useThree();
 useEffect(()=>{if(camera instanceof THREE.OrthographicCamera){camera.zoom=Math.min(exploded?103:90,size.height/(exploded?3.65:3.75),size.width/3.65);camera.updateProjectionMatrix();invalidate();}},[camera,size,exploded,invalidate]);
 return null;
}
function StickerModel({exploded,selected,select,reduced,ringing}:{exploded:boolean;selected:number;select:(n:number)=>void;reduced:boolean;ringing:boolean}) {
 const root=useRef<THREE.Group>(null);
 useFrame(({clock})=>{if(!root.current)return;const t=clock.elapsedTime*2*Math.PI/6;root.current.position.y=reduced?0:Math.sin(t)*.055;root.current.rotation.set(exploded?-.86:-.48+(reduced?0:Math.sin(t)*.045),exploded?-.15:-.37+(reduced?0:Math.cos(t)*.06),exploded?-.30:-.32);});
 const z=(i:number)=>exploded?(2.5-i)*.53:(5-i)*.055-.18;
 return <group ref={root} rotation={[-.48,-.37,-.32]} scale={exploded?.76:1}>
  <Plate color="#D5CBB3" w={2.27} h={3.07} depth={.045} z={z(5)} click={()=>select(5)} highlight={exploded&&selected===5}/>
  <Plate color="#B6C3D0" w={2.06} h={2.85} depth={.075} z={z(4)} metal={.48} click={()=>select(4)} highlight={exploded&&selected===4}/>
  <group position={[0,0,z(3)]} onClick={e=>{e.stopPropagation();select(3);}}>
    <Plate color="#20344E" w={2.08} h={2.86} depth={.045} highlight={exploded&&selected===3}/>
    <mesh position={[-.25,.23,.1]}><boxGeometry args={[.56,.63,.14]}/><meshStandardMaterial color="#101B30" roughness={.5}/></mesh>
    {Array.from({length:6},(_,i)=><mesh key={i} position={[.32,-.72+i*.22,.11]}><boxGeometry args={[.18,.08,.024]}/><meshStandardMaterial color="#c1a65e" metalness={.65} roughness={.4}/></mesh>)}
  </group>
  <group position={[0,0,z(2)]} onClick={e=>{e.stopPropagation();select(2);}}>
    <Plate color="#CAB88C" w={2.06} h={2.84} depth={.025} highlight={exploded&&selected===2}/>
    {[.88,.77,.66].map((r,i)=><mesh key={i} position={[0,.02,.07]}><torusGeometry args={[r,.025,8,70,Math.PI*1.73]}/><meshStandardMaterial color="#b79a62" metalness={.7} roughness={.3}/></mesh>)}
  </group>
  <group position={[0,0,z(1)]} onClick={e=>{e.stopPropagation();select(1);}}>
    <Plate color="#30445E" w={1.92} h={2.65} depth={.03} highlight={exploded&&selected===1}/>
    <mesh rotation={[Math.PI/2,0,0]} position={[0,-.35,.13]}><cylinderGeometry args={[.52,.52,.13,48]}/><meshStandardMaterial color="#A9B7C7" roughness={.48}/></mesh>
    <mesh position={[0,-.35,.205]}><ringGeometry args={[.16,.34,48]}/><meshStandardMaterial color="#67798F" side={THREE.DoubleSide}/></mesh>
  </group>
  <group position={[0,0,z(0)]} onClick={e=>{e.stopPropagation();select(0);}}>
   <Plate color="#FFD83D" depth={.13} highlight={exploded&&selected===0}/><Label z={.169}/>
   <mesh position={[.78,-1.18,.174]}><circleGeometry args={[.047,32]}/><meshStandardMaterial color={ringing?'#82CFFF':'#6D9BBF'} emissive="#82CFFF" emissiveIntensity={ringing?1.4:.22}/></mesh>
  </group>
 </group>;
}
class RenderBoundary extends React.Component<{children:React.ReactNode;fallback:React.ReactNode},{failed:boolean}> {
 state={failed:false};static getDerivedStateFromError(){return {failed:true};}render(){return this.state.failed?this.props.fallback:this.props.children;}
}
export function Sticker({exploded=false,selected=0,select=()=>{},ringing=false}:{exploded?:boolean;selected?:number;select?:(n:number)=>void;ringing?:boolean}) {
 const reduced=!!useReducedMotion();
 const fallback=<div className={'sticker-fallback '+(exploded?'exploded-fallback':'')} aria-label="Illustrated sticker concept">{exploded?layers.map((l,i)=><button key={l.name} className={selected===i?'chosen':''} onClick={()=>select(i)} style={{background:l.color,top:25+i*26}} aria-label={l.name}/>):<div className="fallback-device"><span>⌁</span><strong>stikko.</strong><small>•••••</small></div>}</div>;
 return <div className={'sticker-stage '+(exploded?'exploded':'')} role="img" aria-label={exploded?'Interactive exploded sticker concept':'Yellow adhesive sticker concept in three dimensions'}>
   <div className="contact-shadow"/>
   <RenderBoundary fallback={fallback}><Canvas fallback={fallback} dpr={[1,1.5]} orthographic camera={{position:[0,0,8],zoom:exploded?78:83,near:.1,far:100}} gl={{alpha:true,antialias:true}} frameloop={reduced?'demand':'always'} style={{position:'absolute',inset:0}}>
    <CameraFit exploded={exploded}/><ambientLight intensity={1.05}/><directionalLight position={[-3,6,6]} intensity={2.0} color="#FFF8EE"/><directionalLight position={[4,-2,3]} intensity={.65} color="#B9D8FF"/><directionalLight position={[0,2,-6]} intensity={1.15} color="#ffffff"/>
    <StickerModel exploded={exploded} selected={selected} select={select} reduced={reduced} ringing={ringing}/>
   </Canvas></RenderBoundary>
 </div>;
}
