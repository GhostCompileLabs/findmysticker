import { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowUpRight, Battery, BellRing, Bluetooth, BluetoothOff, ChevronDown, ChevronRight, CircleHelp, CircleStop, Crosshair, FlaskConical, Home, Layers3, LocateFixed, MapPin, Moon, Navigation, Radio, RotateCcw, Signal, Sun, X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Simulator, proximity, signal, type Mode, type TrackerState } from './tracker';
import { HardwareAdapter, hasBluetooth } from './hardware';
import { startBeep, stopBeep } from './audio';
import { Sticker, layers } from './Sticker';
import '@fontsource/manrope/latin-400.css';
import '@fontsource/manrope/latin-500.css';
import '@fontsource/manrope/latin-600.css';
import '@fontsource/manrope/latin-700.css';
import './style.css';
import { LiveDemo } from './LiveDemo';

type Page = 'home'|'find'|'location'|'lab'|'concept'|'demo';
type Log = {time:number;message:string;mode:Mode};
const nav = [{id:'home',label:'Home',Icon:Home},{id:'find',label:'Find',Icon:Crosshair},{id:'location',label:'Location',Icon:MapPin},{id:'lab',label:'Lab',Icon:FlaskConical}] as const;
const formatTime=(t:number)=>new Date(t).toLocaleTimeString([], {hour:'numeric', minute:'2-digit', second:'2-digit'});
function BatteryRing({value}:{value:number|null}){
 const pct=value??0;
 return <div className={'battery-ring '+(value!==null&&value<=15?'low':'')} aria-label={value===null?'Battery unavailable':`Battery ${value}%`}><svg viewBox="0 0 48 48" aria-hidden="true"><circle className="battery-track" cx="24" cy="24" r="19"/><circle className="battery-fill" cx="24" cy="24" r="19" strokeDasharray={`${pct*1.194} 119.4`}/></svg><Battery size={17}/></div>;
}
function Bars({level}:{level:number}){return <div className="bars" aria-label={`${level} of 5 simulated signal bars`}>{Array.from({length:5},(_,i)=><i key={i} style={{height:5+i*4}} className={i<level?'active':''}/>)}</div>}
function App(){
 const [mode,setMode]=useState<Mode>('simulation');const [page,setPage]=useState<Page>('home');
 const sim=useMemo(()=>{const s=new Simulator();void s.connect();return s;},[]);
 const hardware=useMemo(()=>new HardwareAdapter(),[]);
 const adapter=mode==='simulation'?sim:hardware;
 const [state,setState]=useState<TrackerState>(sim.getState());
 const [busy,setBusy]=useState(false);const [error,setError]=useState(''); const [modeMenu,setModeMenu]=useState(false);const [obstruction,setObstruction]=useState(0);
 const [selection,setSelection]=useState(0);
 const [theme,setTheme]=useState<'dark'|'light'>(()=>{try{return localStorage.getItem('fms-theme')==='light'?'light':'dark'}catch{return 'dark'}});
 const [log,setLog]=useState<Log[]>([{time:Date.now(),message:'Virtual sticker connected',mode:'simulation'}]);
 const previous=useRef<{mode:Mode;state:TrackerState}>({mode:'simulation',state:sim.getState()});
 const reduced=useReducedMotion();
 const isSim=mode==='simulation';const connected=state.connected;const low=state.battery!==null&&state.battery<=15;
 const level=isSim?signal(state.distance===null?null:state.distance+obstruction*12,connected):0;
 const rssi=connected&&isSim?-Math.round(43+Math.max(0,(state.distance??0))*2.5+obstruction*18):null;
 const status=connected?(isSim?'Connected — simulated':'Connected'):state.paired?(isSim?'Out of range — simulated':'Disconnected'):(isSim?'Not paired — simulated':'Not paired');
 useEffect(()=>{document.documentElement.dataset.theme=theme;try{localStorage.setItem('fms-theme',theme)}catch{}},[theme]);
 useEffect(()=>{setState(adapter.getState());return adapter.subscribe(setState)},[adapter]);
 useEffect(()=>{if(!state.ringing||!isSim)stopBeep()},[state.ringing,isSim]);
 useEffect(()=>{if(!state.ringing)return;const t=window.setTimeout(()=>{stopBeep();void adapter.ring(false).catch(()=>{})},10000);return()=>clearTimeout(t)},[state.ringing,adapter]);
 useEffect(()=>{const last=previous.current;const messages:string[]=[];
  if(last.mode===mode){
   if(last.state.connected!==state.connected)messages.push(state.connected?(isSim?'Virtual sticker connected':'Bluetooth connected'):(isSim?'Simulated connection lost':'Bluetooth disconnected'));
   if(last.state.ringing!==state.ringing)messages.push(state.ringing?'Ring started':'Ring stopped');
   if(last.state.battery!==null&&state.battery!==null&&last.state.battery>15&&state.battery<=15)messages.push('Low battery');
  }
  if(messages.length)setLog(l=>[...messages.map(message=>({time:Date.now(),message,mode})),...l].slice(0,60));previous.current={mode,state};
 },[mode,state,isSim]);
 useEffect(()=>()=>{stopBeep();sim.dispose();hardware.dispose()},[sim,hardware]);
 function go(next:Page){if(next==='demo'&&state.ringing){stopBeep();void adapter.ring(false).catch(()=>{})}setPage(next);setModeMenu(false);window.scrollTo({top:0,behavior:'instant'})}
 async function run(action:()=>Promise<void>){setBusy(true);setError('');try{await action()}catch(e){setError(e instanceof Error?e.message:String(e))}finally{setBusy(false)}}
 async function changeMode(next:Mode){setModeMenu(false);if(next===mode)return;await run(async()=>{stopBeep();await adapter.disconnect();const newAdapter=next==='simulation'?sim:hardware;if(next==='simulation'){await sim.connect()}setMode(next);setState(newAdapter.getState());setPage('home')})}
 async function toggleRing(){await run(async()=>{const enabled=!state.ringing;if(isSim&&enabled){await startBeep();try{await adapter.ring(true);navigator.vibrate?.(25)}catch(e){stopBeep();throw e}}else{stopBeep();await adapter.ring(enabled)}})}
 function setObs(value:number){setObstruction(value);sim.setObstruction(value)}
 async function preset(which:'near'|'lost'|'low'){await run(async()=>{setObs(0);sim.setBattery(which==='low'?10:82);sim.move(which==='lost'?26:which==='near'?1.5:3.2);if(!sim.getState().paired)await sim.connect()})}
 async function reset(){await run(async()=>{stopBeep();sim.reset();setObstruction(0);await sim.connect();setLog([{time:Date.now(),message:'Simulation reset · virtual sticker connected',mode:'simulation'}])})}
 function ringButton(){return <button className={'primary ring-btn '+(state.ringing?'stop':'')} onClick={()=>void toggleRing()} disabled={!connected||busy}>{state.ringing?<CircleStop/>:<BellRing/>}<span>{state.ringing?'Stop ringing':'Ring sticker'}</span>{state.ringing?<span className="ring-indicator"/>:null}</button>}
 function connectButton(){return <button className="secondary" disabled={busy||(!isSim&&!hasBluetooth()&&!state.paired)} onClick={()=>void run(state.paired?adapter.disconnect:adapter.connect)}>{state.paired?<BluetoothOff/>:<Bluetooth/>}{state.paired?'Disconnect':'Connect sticker'}</button>}
 function statusPill(){return <span className={'status-pill '+(connected?'online':state.paired?'lost':'neutral')} role="status" aria-live="polite">{connected?<Bluetooth size={15}/>:<BluetoothOff size={15}/>} {status}</span>}
 const records=log.filter(l=>l.mode===mode);
 function History({all=false}:{all?:boolean}){return <div className="history">{(all?records:records.slice(0,5)).length?(all?records:records.slice(0,5)).map((l,i)=><div className="event" key={`${l.time}-${i}`}><span className="event-icon">{l.message.includes('lost')||l.message.includes('disconnected')?<BluetoothOff size={18}/>:l.message.includes('Ring')?<BellRing size={18}/>:l.message.includes('battery')?<Battery size={18}/>:<Bluetooth size={18}/>}</span><div><strong>{l.message}</strong><small>{l.mode==='simulation'?'Simulated event':'Hardware event'}</small></div><time>{formatTime(l.time)}</time></div>):<p className="muted">No connection events yet.</p>}</div>}
 return <div className="app">
 <header className="topbar"><div className="shell header-inner"><button className="brand" onClick={()=>go('home')} aria-label="Stikko home"><svg className="calm-peel" viewBox="0 0 100 100" aria-hidden="true"><path fill="var(--primary)" d="M23 6h39c4 0 8 2 11 5l17 18c3 3 4 7 4 12v37c0 12-7 19-19 19H23C11 97 4 90 4 78V25C4 13 11 6 23 6Z"/><path fill="none" stroke="var(--primary-ink)" strokeWidth="6" strokeLinejoin="round" d="M64 8v19c0 8 5 12 13 12h15"/><path fill="none" stroke="var(--primary-ink)" strokeLinecap="round" strokeWidth="7" d="M53 47a18 18 0 0 1 0 25M65 42a30 30 0 0 1 0 36"/><circle cx="41" cy="60" r="6.5" fill="var(--primary-ink)"/></svg><span>stikko<span className="brand-period">.</span></span></button><div className="header-actions"><div className="mode-wrap"><button className="mode-pill" onClick={()=>setModeMenu(!modeMenu)} aria-expanded={modeMenu} aria-label="Switch tracker mode"><span className="mode-dot"/>{isSim?'SIMULATION':'HARDWARE'}<ChevronDown size={14}/></button>{modeMenu&&<div className="mode-menu" role="group" aria-label="Tracker mode"><button disabled={busy} aria-pressed={isSim} onClick={()=>void changeMode('simulation')}>Simulation<span>Virtual data</span></button><button disabled={busy} aria-pressed={!isSim} onClick={()=>void changeMode('hardware')}>Hardware<span>Bluetooth</span></button></div>}</div><button className="icon-button theme-toggle" aria-label={theme==='dark'?'Switch to light theme':'Switch to dark theme'} onClick={()=>setTheme(theme==='dark'?'light':'dark')}>{theme==='dark'?<Sun/>:<Moon/>}</button></div></div></header>
 <main className={`shell content page-${page}`}>
 {error&&<div className="notice danger" role="alert"><span>{error}</span><button className="icon-button" aria-label="Dismiss error" onClick={()=>setError('')}><X/></button></div>}
 {state.alert&&page!=='lab'&&<div className="notice danger" role="alert"><BluetoothOff/><span><strong>Sticker left behind</strong><small>{isSim?'Simulated connection lost.':'Bluetooth connection lost.'}</small></span><button className="icon-button" aria-label="Dismiss alert" onClick={()=>adapter.clearAlert()}><X/></button></div>}
 <motion.div key={page} initial={reduced?false:{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{duration:reduced?0:.22}} className="page-content">
 {page==='home'&&<>
 <div className="page-heading"><div><h1>Your sticker</h1><p>Small enough to stick. Smart enough to find.</p></div><span className="prototype-tag"><span/> Product prototype</span></div>
 {!isSim&&<div className="notice"><Bluetooth size={20}/><div><strong>Experimental hardware mode</strong><small>{hasBluetooth()?'Pair a compatible sticker running the custom BLE firmware. Precise location is unavailable.':'Web Bluetooth requires a supported Chromium browser over HTTPS or localhost.'} Hardware not physically validated.</small></div></div>}
 <div className="home-grid">
  <section className="card device-card"><div className="device-head"><div><p className="caption">YOUR DEVICE</p><h2>{state.name}</h2></div><span className="concept-label"><Layers3 size={15}/> Concept</span></div>
   <div className="hero-product"><Sticker ringing={state.ringing}/><div className="product-caption"><span>Adhesive BLE sticker</span><span>Concept render</span></div></div>
   <div className="device-bottom">{statusPill()}<span className="device-meta">{isSim?'Virtual device':'Bluetooth device'}</span></div>
  </section>
  <section className="card control-card"><div className="control-heading"><div><p className="caption">DEVICE STATUS</p><h2>{connected?'Ready to find':state.paired?'Connection lost':'Connect sticker'}</h2></div><span className="device-icon"><Radio/></span></div>
   <div className="metric-row"><BatteryRing value={state.battery}/><div><strong className={low?'danger-text':''}>{state.battery===null?'Battery unavailable':`Battery ${state.battery}%`}{isSim?' — simulated':''}</strong><small>{low?'Low battery':state.battery===null?'Connect to read battery':'Power level'}</small></div></div>
   <div className="metric-row"><span className="metric-glyph"><Bars level={level}/></span><div><strong>{isSim?'Simulated RSSI':'Signal strength'}</strong><small>{rssi!==null?`${rssi} dBm · ${proximity(state.distance,connected)}`:isSim?'No simulated signal':'RSSI unavailable over this adapter'}</small></div></div>
   <div className="control-actions">{ringButton()}{connectButton()}<p className="hint">{isSim?'Simulated ring plays through your device.':'Ring command sent to connected BLE hardware.'} Stops after 10 seconds.</p></div>
  </section>
 </div>
 <section className="demo-entry"><div><span className="quick-icon"><Crosshair/></span><div><h3>Try the live product demo</h3><small>Stick Stikko on an object, lose it, then find it.</small></div></div><button className="primary" onClick={()=>go('demo')}>Live demo <ChevronRight size={17}/></button></section>
 <div className="quick-grid">
 <button className="card quick-card" onClick={()=>go('find')}><span className="quick-icon"><Crosshair/></span><div><strong>Find precisely</strong><small>{isSim?'Proximity simulation':'Bluetooth connection'}</small></div><ChevronRight className="quick-chevron"/></button>
 <button className="card quick-card" onClick={()=>go('location')}><span className="quick-icon"><MapPin/></span><div><strong>Last known</strong><small>{state.lastSeen?.simulated?'Simulated location event':state.lastSeen?'Phone location recorded':'No location recorded'}</small></div><ChevronRight className="quick-chevron"/></button>
 <button className="card quick-card" onClick={()=>go('concept')}><span className="quick-icon"><Layers3/></span><div><strong>Hardware concept</strong><small>Explore the layers</small></div><ChevronRight className="quick-chevron"/></button>
 </div></>}
 {page==='demo'&&<LiveDemo exit={()=>go('home')}/> }
 {page==='find'&&<>
 <div className="page-heading"><div><h1>Find precisely</h1><p>{isSim?'A simulated proximity experience.':'Find using the Bluetooth connection.'}</p></div><span className="prototype-tag">{isSim?'SIMULATION':'HARDWARE'}</span></div>
 <div className="find-grid"><section className="card radar-card"><div className="radar-head">{statusPill()}<span className="caption">{isSim?'DEMO RADAR':'BLE ONLY'}</span></div>
 <div className={'radar-field '+(connected&&isSim?'active':'')} aria-label="Illustrative proximity radar">
 <div className="radar-axis x"/><div className="radar-axis y"/>{[1,2,3,4].map(i=><div className={'radar-circle radar-ripple '+(i===4?'outer':'')} key={i} style={{width:i*23+'%',aspectRatio:'1',animationDelay:`${i*-.22}s`}}/>)}
 <div className="radar-direction">{connected&&isSim?<Navigation size={24}/>:<Crosshair size={24}/>}</div>
 <div className={'radar-target '+(connected&&isSim?'locked':'')}><span><Radio size={27}/></span></div><span className="radar-edge">ILLUSTRATIVE FIELD</span></div>
 <div className="distance-block"><span className="caption">{isSim?'SIMULATED DISTANCE':'DISTANCE UNAVAILABLE'}</span><div className="distance">{connected&&isSim&&state.distance!==null?<><strong>≈ {state.distance.toFixed(1)}</strong><span> m</span></>:<strong>—</strong>}</div><span className="distance-pill">{isSim?'Simulated distance':'No UWB ranging'}</span></div>
 </section><section className="card find-sheet"><span className="sheet-handle"/><div className="sheet-icon"><Navigation/></div><h2>{isSim&&connected?'Move slowly':isSim?'No simulated signal':'Bluetooth only'}</h2><p>{isSim?connected?'Use the lab controls to see how the illustrative radar responds as you approach.':'Reconnect the virtual sticker or adjust its distance in the lab.':'This prototype does not measure direction or distance on physical BLE devices.'}</p>
 <div className="signal-row"><div><strong>{isSim?'Simulated signal':'Signal unavailable'}</strong><small>{isSim&&connected?proximity(state.distance,connected):'Not measured'}</small></div><Bars level={level}/></div>{ringButton()}<button className="secondary" onClick={()=>go(isSim?'lab':'home')}>{isSim?'Open Simulation Lab':'Return home'}<ChevronRight size={18}/></button></section></div>
 </>}
 {page==='location'&&<>
 <div className="page-heading"><div><h1>Location</h1><p>Connection history, not a live GPS feed.</p></div></div>
 <div className="location-grid"><section className="card location-card"><div className="abstract-map"><div className="grid-center"><MapPin size={38}/><h2>{state.lastSeen&&!state.lastSeen.simulated?'Phone location recorded':'No real GPS data yet'}</h2><p>{state.lastSeen&&!state.lastSeen.simulated?'Recorded by this browser while connected.':'No fabricated addresses or coordinates.'}</p></div><span className="map-note">LOCATION PLACEHOLDER</span></div>
 <div className="last-row"><span className="quick-icon"><LocateFixed/></span><div><strong>{state.lastSeen?.simulated?'Last known — simulated':state.lastSeen?'Last known — phone location':'No location recorded'}</strong><small>{state.lastSeen?`Recorded ${formatTime(state.lastSeen.timestamp)}`:'Connect a sticker to record a location.'}</small>{state.lastSeen&&!state.lastSeen.simulated&&<small className="coordinates">{state.lastSeen.lat?.toFixed(5)}, {state.lastSeen.lon?.toFixed(5)}</small>}</div></div>
 {!isSim&&<button className="secondary" disabled={!connected||busy} onClick={()=>void run(hardware.rememberLocation)}>Record phone location</button>}</section>
 <section className="card history-card"><h2>Connection history</h2><p className="muted">{isSim?'Simulated events only.':'Events from the current hardware session.'}</p><History/></section></div></>}
 {page==='concept'&&<>
 <div className="page-heading"><div><h1>Hardware concept</h1><p>Explore the proposed adhesive BLE sticker.</p></div><span className="concept-badge"><Layers3 size={16}/> Concept — not physically validated</span></div>
 <section className="concept-grid"><div className="card exploded-card"><div className="exploded-top"><span className="caption">EXPLODED VIEW</span><span className="annotation"><span/> Select a layer</span></div><Sticker exploded selected={selection} select={setSelection}/><div className="exploded-caption">Concept illustration · not to scale</div></div>
 <div className="card layers-card"><h2>Inside the sticker</h2><div className="layer-list">{layers.map((l,i)=><button className={'layer '+(selection===i?'selected':'')} key={l.name} onClick={()=>setSelection(i)} aria-pressed={selection===i}><span className="layer-swatch" style={{background:l.color}}/><strong>{l.name}</strong><ChevronRight size={18}/></button>)}</div><div className="layer-info" aria-live="polite"><h3>{layers[selection].name}</h3><p>{layers[selection].detail}</p></div></div></section>
 </>}
 {page==='lab'&&<>
 <div className="page-heading"><div><h1>Simulation Lab</h1><p>Test realistic product states without a physical sticker.</p></div><button className="secondary reset-btn" disabled={!isSim||busy} onClick={()=>void reset()}><RotateCcw size={17}/> Reset</button></div>
 <div className="lab-banner"><FlaskConical size={20}/><div><strong>Simulation only</strong><small>All lab controls and readings are virtual. They do not affect Bluetooth hardware.</small></div></div>
 {!isSim?<div className="card disabled-lab"><h2>Lab controls unavailable in Hardware mode</h2><p>Switch to Simulation before changing virtual measurements.</p><button className="primary" onClick={()=>void changeMode('simulation')}>Switch to Simulation</button></div>:<div className="lab-grid"><section className="card lab-card"><h2>Environment</h2><div className="presets">{([{id:'near',label:'Near',I:LocateFixed},{id:'lost',label:'Lost',I:BluetoothOff},{id:'low',label:'Low battery',I:Battery}] as const).map(({id,label,I})=><button className="preset" key={id} onClick={()=>void preset(id)} disabled={busy}><I size={19}/>{label}</button>)}</div>
 <div className="slider-group"><label htmlFor="distance">Simulated distance <strong>{state.distance?.toFixed(1)} m</strong></label><input id="distance" type="range" min=".5" max="30" step=".1" value={state.distance??3.2} onChange={e=>sim.move(Number(e.target.value))}/><div className="range-labels"><span>0.5 m</span><span>30 m</span></div></div>
 <div className="slider-group"><label htmlFor="obstruction">Signal obstruction <strong>{Math.round(obstruction*100)}%</strong></label><input id="obstruction" type="range" min="0" max="100" step="10" value={obstruction*100} onChange={e=>setObs(Number(e.target.value)/100)}/><div className="range-labels"><span>Clear</span><span>Obstructed</span></div></div>
 <div className="slider-group"><label htmlFor="battery">Simulated battery <strong>{state.battery}%</strong></label><input id="battery" type="range" min="0" max="100" value={state.battery??0} onChange={e=>sim.setBattery(Number(e.target.value))}/><div className="range-labels"><span>Empty</span><span>Full</span></div></div>
 <div className="connection-control"><div><strong>Virtual connection</strong><small>{state.paired?'Pairing enabled':'Pairing disabled'}</small></div><button role="switch" className={'switch '+(state.paired?'on':'')} aria-label="Virtual connection" aria-checked={state.paired} disabled={busy} onClick={()=>void run(state.paired?sim.disconnect:sim.connect)}><span/></button></div></section>
 <section className="card event-card"><div className="event-card-heading"><div><h2>Simulated readings</h2><p className="muted">Changes appear in real time.</p></div><span className="lab-icon"><Signal/></span></div><div className="lab-readouts"><div><small>RSSI · simulated</small><strong>{rssi===null?'—':rssi+' dBm'}</strong></div><div><small>Battery · simulated</small><strong>{state.battery}%</strong></div></div><div className="lab-status">{statusPill()}</div><div className="divider"/><h2>Event log</h2><History all/></section></div>}
 </>}
 </motion.div>
 <footer><span>© 2026 John Darby &amp; Angelina Bruso. All rights reserved.</span><span>{isSim?'Simulation prototype · No actual tracking':'Experimental hardware · Not physically validated'}</span></footer>
 </main>
 <nav className="bottom-nav" aria-label="Primary navigation"><div>{nav.map(({id,label,Icon})=><button key={id} className={page===id||id==='home'&&page==='concept'?'active':''} aria-current={page===id?'page':undefined} onClick={()=>go(id)}><Icon size={22}/><span>{label}</span></button>)}</div></nav>
 </div>
}
createRoot(document.getElementById('root')!).render(<App/>);
