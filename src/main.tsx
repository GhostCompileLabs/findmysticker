import { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Simulator, proximity, signal, type Mode, type TrackerState } from './tracker';
import { HardwareAdapter, hasBluetooth } from './hardware';
import { startBeep, stopBeep } from './audio';
import { Ripple } from './components/magicui/ripple';
import { ShimmerButton } from './components/magicui/shimmer-button';
import { NumberTicker } from './components/magicui/number-ticker';
import { MagicCard } from './components/magicui/magic-card';
import { BorderBeam } from './components/magicui/border-beam';
import { useReducedMotion } from 'motion/react';
import '@fontsource/space-grotesk/latin-500.css';
import '@fontsource/space-grotesk/latin-700.css';
import '@fontsource/geist/latin-400.css';
import '@fontsource/geist/latin-500.css';
import '@fontsource/geist/latin-600.css';
import '@fontsource/geist/latin-700.css';
import './style.css';

function Reading({ value, decimals = 0 }: {value: number; decimals?: number}) {
  const reduce = useReducedMotion();
  const initial = useRef(value);
  const formatted = value.toFixed(decimals);
  return <span className="numeric" aria-label={formatted}>{reduce ? formatted : <NumberTicker aria-hidden="true" value={value} startValue={initial.current} decimalPlaces={decimals} className="ticker-value" />}</span>;
}

function PeelMark({ink=false}: {ink?: boolean}) {
  const surface=ink?'#121118':'#C5FF41';
  const detail=ink?'#C5FF41':'#121118';
  return <svg className="peel-mark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
    <path d="M23 6h39c4 0 8 2 11 5l17 18c3 3 4 7 4 12v37c0 12-7 19-19 19H23C11 97 4 90 4 78V25C4 13 11 6 23 6Z" fill={surface}/>
    <path d="M64 8v19c0 8 5 12 13 12h15" fill="none" stroke={detail} strokeWidth="6" strokeLinejoin="round"/>
    <path d="M53 47a18 18 0 0 1 0 25M65 42a30 30 0 0 1 0 36" stroke={detail} strokeWidth="7" fill="none" strokeLinecap="round"/>
    <circle cx="41" cy="60" r="6.5" fill={detail}/>
  </svg>;
}
function App() {
  const [mode,setMode] = useState<Mode>('simulation');
  const sim = useMemo(() => new Simulator(), []);
  const hardware = useMemo(() => new HardwareAdapter(), []);
  const adapter = mode === 'simulation' ? sim : hardware;
  const [state,setState] = useState<TrackerState>(sim.getState());
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [showInfo,setShowInfo] = useState(false);
  const [alerts,setAlerts] = useState(true);
  useEffect(() => { setState(adapter.getState()); return adapter.subscribe(setState); }, [adapter]);
  useEffect(() => { if (!state.ringing || mode !== 'simulation') stopBeep(); }, [state.ringing,mode]);
  useEffect(() => {
    if (!state.ringing) return;
    const timer = window.setTimeout(() => { stopBeep(); void adapter.ring(false).catch(() => {}); }, 10000);
    return () => clearTimeout(timer);
  }, [state.ringing,adapter]);
  useEffect(() => {
    if (mode !== 'simulation' || !state.connected) return;
    const timer = window.setInterval(() => sim.setBattery((sim.getState().battery ?? 0) - 1), 30000);
    return () => clearInterval(timer);
  }, [mode,state.connected,sim]);
  useEffect(() => () => { stopBeep(); sim.dispose(); hardware.dispose(); }, [sim,hardware]);
  async function run(action: () => Promise<void>) {
    setBusy(true); setError('');
    try { await action(); } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  }
  async function changeMode(next: Mode) {
    if(next === mode) return;
    await run(async () => { stopBeep(); await adapter.disconnect(); setMode(next); setState((next === 'simulation' ? sim : hardware).getState()); });
  }
  async function toggleRing() {
    await run(async () => {
      const enabled = !state.ringing;
      if (mode === 'simulation' && enabled) {
        await startBeep();
        try { await adapter.ring(true); } catch(e) { stopBeep(); throw e; }
      } else { stopBeep(); await adapter.ring(enabled); }
    });
  }
  const reducedMotion = useReducedMotion();
  const connected = state.connected;
  const level = signal(state.distance, connected);
  const status = !state.paired ? 'Not paired' : connected ? 'Connected' : 'Out of range';
  const proximityLabel = !state.paired ? 'Pair your sticker' : proximity(state.distance, connected);
  return <div className="shell">
    <header className="topbar">
      <a className="brand stikko-brand" href="#top" aria-label="Stikko home"><PeelMark/>stikko<span>.</span></a>
      <button className="icon-button" onClick={() => setShowInfo(!showInfo)} aria-expanded={showInfo} aria-label="About this prototype">?</button>
    </header>
    <main id="top">
      <section className="intro">
        <div><h1>Find what matters<span className="headline-dot">.</span></h1><p className="sub">Your sticker, right where you need it.</p></div>
        <div className="segmented" aria-label="Tracker mode"><button aria-pressed={mode==='simulation'} disabled={busy} onClick={() => void changeMode('simulation')}>Simulator</button><button aria-pressed={mode==='hardware'} disabled={busy} onClick={() => void changeMode('hardware')}>Hardware</button></div>
      </section>
      {showInfo && <aside className="notice info"><strong>About the prototype</strong><p>Simulator mode requires no physical sticker. Its distance, battery and location are demonstration values. Hardware mode uses an experimental custom BLE profile and does not support precise distance measurement.</p><button className="plain" onClick={()=>setShowInfo(false)}>Close</button></aside>}
      {mode==='hardware' && <aside className="notice info"><strong>Hardware lab</strong><p>{hasBluetooth() ? 'Connect a sticker running the documented BLE firmware profile. Battery is read on connection; proximity is not available.' : 'Web Bluetooth is not supported in this browser. Use a compatible Chromium browser on HTTPS or localhost.'} No live device has been validated yet.</p></aside>}
      {error && <aside className="notice danger" role="alert">{error}<button className="plain" onClick={()=>setError('')}>Dismiss</button></aside>}
      {state.alert && alerts && <aside className="notice danger" role="alert"><div><strong>Sticker left behind</strong><p>Connection lost. Check the last known location.</p></div><button className="plain" onClick={()=>adapter.clearAlert()}>Dismiss</button></aside>}
      <div className="layout">
        <section className="tracker card" aria-label="Tracker">
          {connected && !reducedMotion && <BorderBeam size={180} duration={9} colorFrom="#B9A2FF" colorTo="#C5FF41" />}
          <div className="card-top"><div className="device-id"><span className="dot-device" aria-hidden="true"><PeelMark/></span><div><h2>{state.name}</h2><p>{mode==='simulation'?'Virtual BLE tracker':'Bluetooth device'}</p></div></div><span className={'status '+(connected?'online':'offline')}><i/>{status}</span></div>
          <div className={'radar '+(connected?'active':'')+(state.ringing?' ringing':'')} aria-label="Illustration of adhesive tracker">
            <Ripple className="radar-ripple" mainCircleSize={100} mainCircleOpacity={0.44} numCircles={6} aria-hidden="true"/>
            <div className="cross horizontal"/><div className="cross vertical"/>
            <div className="sticker"><div className="sticker-antenna"><i/><i/><i/></div><div className="sticker-logo"><PeelMark ink/></div><div className="sticker-vents"><i/><i/><i/><i/></div><span className={'led '+(connected?'lit':'')}/></div>
            <div className="radar-label"><i/> {state.ringing?'RINGING':connected?'SIGNAL ACTIVE':'TRACKER CONCEPT'}</div>
          </div>
          <div className="reading"><p className="eyebrow">PROXIMITY</p><h3>{proximityLabel}</h3><div className="distance">{connected&&state.distance!==null?<><strong><Reading value={state.distance} decimals={1}/></strong><span> m away (simulated)</span></>:<span>{connected?'BLE connected':'No active connection'}</span>}</div><div className="signal" aria-label={level+' of 5 signal bars'}>{Array.from({length:5},(_,i)=><i className={i<level?'filled':''} key={i}/>)}</div></div>
          <div className="actions"><ShimmerButton className="primary" background="#C5FF41" shimmerColor="#F8F7FC" shimmerDuration="3.6s" borderRadius="16px" disabled={busy||!connected} onClick={()=>void toggleRing()}><span aria-hidden="true">{state.ringing?'■':'◖))'}</span>{state.ringing?'Stop ringing':'Ring sticker'}</ShimmerButton><button className="secondary" disabled={busy || (mode==='hardware'&&!hasBluetooth()&&!state.paired)} onClick={()=>void run(state.paired?adapter.disconnect:adapter.connect)}>{state.paired?'Unpair':'Pair sticker'}</button></div>
          <p className="hint">{mode==='simulation'?'Virtual ring plays through this device.':'Ring command is sent to the physical tracker.'} Auto-stops after 10 sec.</p>
        </section>
        <div className="side">
          <MagicCard className="card magic-panel details-panel" gradientFrom="#B9A2FF" gradientTo="#FF86B7" gradientColor="#B9A2FF" gradientOpacity={0.12}><section className="details"><div className="section-heading"><h2>Sticker health</h2><span className="detail-icon battery-icon" aria-hidden="true">▰</span></div><div className="battery-read"><strong>{state.battery===null?'—':<><Reading value={state.battery}/>%</>}</strong><span>{state.battery===null?'Unknown':state.battery<=15?'Low battery':'Battery remaining'}</span></div><div className="battery-track"><div style={{width:(state.battery??0)+'%',background:state.battery!==null&&state.battery<=15?'#FF86B7':undefined}}/></div><div className="rule"/><div className="switch-row"><div><strong>Separation alerts</strong><p>Notify inside this dashboard on disconnect</p></div><button className={'switch '+(alerts?'on':'')} role="switch" aria-checked={alerts} aria-label="Separation alerts" onClick={()=>setAlerts(!alerts)}><i/></button></div></section></MagicCard>
          <MagicCard className="card magic-panel location-panel" gradientFrom="#FF86B7" gradientTo="#B9A2FF" gradientColor="#FF86B7" gradientOpacity={0.1}><section className="last"><div className="section-heading"><h2>Last known location</h2><span className="detail-icon location-icon" aria-hidden="true">⌖</span></div>
            <div className="map" aria-label="Illustrative location display"><div className="map-grid"/><div className="map-road a"/><div className="map-road b"/><div className="map-road c"/><div className="map-park"/><div className={'map-pin '+(!state.lastSeen?'muted':'')}><i/></div><span className="map-caption">{state.lastSeen?.simulated?'DEMO MAP · NOT LIVE':state.lastSeen?'LOCATION RECORDED':'NO LOCATION YET'}</span></div>
            <strong>{state.lastSeen?.label??'No location recorded'}</strong><p>{state.lastSeen ? new Date(state.lastSeen.timestamp).toLocaleString() : mode==='simulation'?'Pair the simulator to record a demo location.':'Connect and record your phone location.'}</p>
            {state.lastSeen && <p className="coordinates">{state.lastSeen.lat.toFixed(4)}, {state.lastSeen.lon.toFixed(4)} {state.lastSeen.simulated?'· mock coordinates':''}</p>}
            {mode==='hardware' && <button className="secondary wide" disabled={!connected||busy} onClick={()=>void run(hardware.rememberLocation)}>Record phone location</button>}
          </section></MagicCard>
        </div>
      </div>
      {mode==='simulation' && <section className="card simulation"><div className="section-heading"><div><h2>Simulation lab</h2><p>Test how the application reacts without a device.</p></div><button className="plain reset" onClick={()=>{stopBeep();sim.reset();setError('');}}>Reset</button></div><div className="sim-controls"><div><label htmlFor="distance">Distance from sticker <strong>{state.distance?.toFixed(1)} m</strong></label><input id="distance" type="range" min="0.5" max="30" step="0.5" value={state.distance??2} onChange={e=>sim.move(Number(e.target.value))}/><div className="range-labels"><span>0.5 m</span><span>20 m disconnect threshold</span><span>30 m</span></div></div><div><label htmlFor="battery">Battery level <strong>{state.battery}%</strong></label><input id="battery" type="range" min="0" max="100" value={state.battery??0} onChange={e=>sim.setBattery(Number(e.target.value))}/><div className="range-labels"><span>Depleted</span><span>Full</span></div></div></div><div className="scenarios"><button className="chip" onClick={()=>sim.move(2)}>Nearby</button><button className="chip" onClick={()=>sim.move(25)}>Walk away</button><button className="chip" onClick={()=>sim.setBattery(10)}>Low battery</button><button className="chip" onClick={()=>sim.setBattery(100)}>Recharge</button></div></section>}
      <footer><span>STIKKO / PROTOTYPE v0.3 <a className="block mt-1 text-[#B9A2FF] underline text-[11px] normal-case tracking-normal" href="./NOTICE.txt" target="_blank" rel="noopener noreferrer">© 2026 John Darby &amp; Angelina Bruso. All rights reserved.</a></span><span>{mode==='simulation'?'SIMULATED DATA · NO REAL TRACKING':'EXPERIMENTAL HARDWARE MODE'}</span></footer>
    </main>
  </div>;
}
createRoot(document.getElementById('root')!).render(<App/>);

