import { store } from './storage';

// Ovoz fayllarsiz, WebAudio bilan: sahifa yengil qoladi.
let ctx: AudioContext | null = null;
let on = store.get('og_sound') !== 'off';

export const soundOn = () => on;
export function setSound(v: boolean) { on = v; store.set('og_sound', v ? 'on' : 'off'); }

/** iOS ovozni faqat bosish ichida ochadi, shuning uchun har bosishda chaqiriladi. */
export function unlockSound() {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
  } catch { /* ovozsiz davom etadi */ }
}

function tone(freq: number, at: number, len: number, vol: number, type: OscillatorType = 'sine', to?: number) {
  if (!on || !ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + len);
}
const buzz = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch { /* ruxsat yo'q */ } };

export const tick = () => { tone(1500, 0, 0.035, 0.07, 'triangle'); buzz(6); };
export const drop = () => tone(900, 0, 0.09, 0.05, 'sine', 420);
export const rattle = () => { tone(190, 0, 0.06, 0.12, 'triangle'); buzz(14); };
export const pop = () => { tone(260, 0, 0.16, 0.16, 'triangle', 780); buzz(30); };
export const fanfare = () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.5, 0.09, 'triangle')); buzz([30, 50, 60]); };
