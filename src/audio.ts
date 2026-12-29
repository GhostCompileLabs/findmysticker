// An ordinary diagnostic beep, not music. Audio begins only after user activation.
let context: AudioContext | undefined;
let timer: ReturnType<typeof setInterval> | undefined;
let oscillator: OscillatorNode | undefined;
export async function startBeep() {
  stopBeep();
  context ??= new AudioContext();
  await context.resume();
  const pulse = () => {
    if (!context) return;
    const now = context.currentTime;
    const node = context.createOscillator(); const gain = context.createGain(); oscillator = node;
    node.type = 'sine'; node.frequency.value = 880;
    gain.gain.setValueAtTime(0, now); gain.gain.linearRampToValueAtTime(0.08, now + 0.015);
    gain.gain.setValueAtTime(0.08, now + 0.12); gain.gain.linearRampToValueAtTime(0, now + 0.18);
    node.connect(gain).connect(context.destination); node.start(now); node.stop(now + 0.2);
  };
  pulse(); timer = setInterval(pulse, 520);
}
export function stopBeep() { if (timer !== undefined) clearInterval(timer); timer = undefined; try { oscillator?.stop(); } catch { /* already stopped */ } oscillator = undefined; }
