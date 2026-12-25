import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from 'motion/react';
import { shortLabel, type GameProps } from '../../lib/games';
import { useI18n } from '../../lib/i18n';
import { drop, pop } from '../../lib/sound';
import PrizeIcon from '../PrizeIcon';

const HOLD_MS = 3200;
const STEM = 'M200 392C196 340 216 306 204 262C194 224 188 200 200 158';
// [x, y, burchak, o'lcham, qaysi bosqichda chiqadi]
const LEAVES: [number, number, number, number, number][] = [
  [203, 350, 62, 0.8, 0.12], [205, 326, -58, 0.9, 0.24], [209, 290, 58, 1.05, 0.36],
  [203, 256, -62, 1.05, 0.48], [195, 222, 56, 0.9, 0.6], [193, 200, -56, 0.72, 0.7],
];
const GRASS = Array.from({ length: 17 }, (_, i) => ({ x: 76 + i * 15.5, h: 20 + ((i * 37) % 23), lean: ((i * 53) % 15) - 7, from: (i % 6) * 0.07 }));

export default function Sprout({ won, phase, disabled, onStart, onFinish }: GameProps) {
  const { t, lang } = useI18n();
  const reduced = useReducedMotion();
  const p = useMotionValue(phase === 'done' ? 1 : 0);
  const [holding, setHolding] = useState(false);
  const [open, setOpen] = useState(phase === 'done');
  const held = useRef(false);
  const finish = useRef(onFinish);
  finish.current = onFinish;

  const hold = (v: boolean) => { held.current = v; setHolding(v); };

  useEffect(() => {
    if (phase !== 'play') return;
    let raf = 0, last = performance.now(), nextDrop = 0, bloom = 0;
    // Suv quyilgan paytdagina o'sadi. Bosib turish qiyin bo'lsa ham, oxiriga yetadi: qo'yib yuborilganda sekin davom etadi
    const loop = (now: number) => {
      const dt = Math.min(now - last, 60);
      last = now;
      const next = Math.min(1, p.get() + (dt / HOLD_MS) * (reduced ? 6 : held.current ? 1 : 0.12));
      p.set(next);
      if (held.current && now > nextDrop) { drop(); nextDrop = now + 190; }
      if (next < 1) { raf = requestAnimationFrame(loop); return; }
      hold(false);
      setOpen(true);
      pop();
      bloom = window.setTimeout(() => finish.current(), 900);
    };
    raf = requestAnimationFrame(loop);
    const up = () => hold(false);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('blur', up);
    return () => { cancelAnimationFrame(raf); clearTimeout(bloom); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); window.removeEventListener('blur', up); };
  }, [phase]);

  const bud = useAttr<SVGGElement>(p, 'transform', (v) => `translate(200 156) scale(${part(v, 0.72, 0.28)})`);
  const seed = useTransform(p, [0, 0.1], [1, 0]);
  const text = won ? shortLabel(won, lang, t) : '';
  const playing = phase === 'play' && !open;

  return (
    <div className="sprout" data-phase={phase}>
      <svg viewBox="0 0 400 480" aria-hidden="true">
        <path d="M70 0H330V13A9 9 0 0 1 321 22H79A9 9 0 0 1 70 13Z" fill="#0b3b25" />
        <path d="M88 22H312V29H88Z" fill="#ffd9ec" />
        <path d="M88 29H312L386 402H14Z" fill="url(#lamp)" />
        <defs><linearGradient id="lamp" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fff" stopOpacity=".85" /><stop offset="1" stopColor="#fff" stopOpacity=".08" /></linearGradient></defs>
        {GRASS.map((g) => <Blade key={g.x} p={p} {...g} />)}
        <motion.path d={STEM} fill="none" stroke="#2f8f4e" strokeWidth="9" strokeLinecap="round" style={{ pathLength: p, opacity: useTransform(p, [0, 0.02], [0, 1]) }} />
        {LEAVES.map(([x, y, r, s, from]) => <Leaf key={y} p={p} x={x} y={y} r={r} s={s} from={from} />)}
        <g ref={bud}>
          {Array.from({ length: 9 }, (_, i) => (
            <path key={i} className="petal" d="M0 -30C-30 -58 -26 -104 0 -116C26 -104 30 -58 0 -30Z" fill={i % 2 ? '#d81b6f' : '#ee4c94'}
              style={{ transform: `rotate(${i * 40}deg) scale(${open ? 1 : 0.26})`, transitionDelay: `${i * 30}ms` }} />
          ))}
          <motion.g initial={false} animate={{ scale: open ? 1 : 0.2, opacity: open ? 1 : 0 }} transition={{ type: 'spring', stiffness: 160, damping: 13, delay: open ? 0.2 : 0 }}>
            <circle r="56" fill="#fff" stroke="#ffc83a" strokeWidth="7" />
            {won && <g color="#0b3b25" fill="#0b3b25"><PrizeIcon kind={won.kind} x="-18" y="-44" width="36" height="36" /><text y="24" textAnchor="middle" fontWeight="800" fontSize={text.length <= 4 ? 34 : text.length > 9 ? 14 : 20}>{text}</text></g>}
          </motion.g>
        </g>
        <path d="M34 392H366L348 462A16 16 0 0 1 332 474H68A16 16 0 0 1 52 462Z" fill="#fff" />
        <path d="M34 392H366L363 404H37Z" fill="#5a3a22" />
        <path d="M24 384H376A6 6 0 0 1 376 397H24A6 6 0 0 1 24 384Z" fill="#7a5030" />
        <motion.g style={{ opacity: seed }}><ellipse cx="200" cy="383" rx="15" ry="10" fill="#ffc83a" stroke="#a86a10" strokeWidth="2.500" /><path d="M200 374C198 364 204 358 212 357C212 366 208 372 200 374Z" fill="#2f8f4e" /></motion.g>
        <g className="can" data-on={holding || undefined}>
          <path d="M322 92H376A6 6 0 0 1 382 98V152A12 12 0 0 1 370 164H328A12 12 0 0 1 316 152V98A6 6 0 0 1 322 92Z" fill="#1b5e3e" />
          <path d="M316 146L274 108L266 114L316 162Z" fill="#1b5e3e" /><path d="M258 116L282 92L288 98L264 124Z" fill="#124730" />
          <path d="M330 92C330 62 382 62 382 104" fill="none" stroke="#124730" strokeWidth="8" strokeLinecap="round" />
          <path d="M349 116C341 128 338 132 338 138A11 11 0 0 0 360 138C360 132 357 128 349 116Z" fill="#bfe6ff" />
        </g>
        {holding && <g className="rain">{[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d="M0 0C-4 8 -5 10 -5 13A5 5 0 0 0 5 13C5 10 4 8 0 0Z" fill="#3aa7e8" style={{ ['--x' as string]: `${206 + ((i * 23) % 52)}px`, animationDelay: `${i * -0.11}s` }} />)}</g>}
      </svg>
      <button type="button" className="go water" disabled={disabled && !playing} data-holding={holding || undefined}
        onClick={() => { if (phase === 'idle') onStart(); }}
        onPointerDown={() => { if (playing) hold(true); }} onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => { if (playing && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); if (!e.repeat) hold(true); } }} onKeyUp={() => hold(false)} onBlur={() => hold(false)}>
        <motion.i style={{ scaleX: p }} /><span>{phase === 'idle' ? t.games.sprout.cta : t.games.sprout.busy}</span>
      </button>
    </div>
  );
}

const part = (v: number, from: number, len: number) => Math.max(0, Math.min(1, (v - from) / len));

/** O'sish qiymatini React'siz to'g'ridan-to'g'ri SVG atributiga yozadi: eski telefonda ham silliq. */
function useAttr<T extends SVGElement>(p: MotionValue<number>, attr: string, fn: (v: number) => string) {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const set = (v: number) => ref.current?.setAttribute(attr, fn(v));
    set(p.get());
    return p.on('change', set);
  }, [p]);
  return ref;
}

function Leaf({ p, x, y, r, s, from }: { p: MotionValue<number>; x: number; y: number; r: number; s: number; from: number }) {
  const ref = useAttr<SVGGElement>(p, 'transform', (v) => `translate(${x} ${y}) rotate(${r}) scale(${s * part(v, from, 0.2)})`);
  return <g ref={ref}><path d="M0 0C-24 -18 -26 -56 0 -82C26 -56 24 -18 0 0Z" fill={r > 0 ? '#5fb548' : '#3f9d4a'} /><path d="M0 -4V-62" stroke="#dff3b8" strokeWidth="2.500" strokeLinecap="round" opacity=".7" /></g>;
}
function Blade({ p, x, h, lean, from }: { p: MotionValue<number>; x: number; h: number; lean: number; from: number }) {
  const k = (v: number) => 0.12 + 0.88 * part(v, from, 0.45);
  const stem = useAttr<SVGPathElement>(p, 'd', (v) => `M${x} 390Q${x} ${390 - h * k(v) * 0.6} ${x + lean * k(v)} ${390 - h * k(v)}`);
  const top = useAttr<SVGPathElement>(p, 'transform', (v) => `translate(${x + lean * k(v)} ${390 - h * k(v)}) scale(${0.35 + k(v) * 0.65})`);
  return <><path ref={stem} fill="none" stroke="#7cc04a" strokeWidth="3" strokeLinecap="round" /><path ref={top} d="M0 0C-9 2 -12 -5 -9 -9C-3 -9 0 -5 0 0C0 -5 3 -9 9 -9C12 -5 9 2 0 0Z" fill="#4fa63f" /></>;
}
