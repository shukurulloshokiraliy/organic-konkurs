import { useEffect, useMemo, useRef } from 'react';
import { animate, useReducedMotion } from 'motion/react';
import type { Kind } from '../../lib/api';
import { buildSegments, segmentAt, shortLabel, stopAngle, type GameProps } from '../../lib/games';
import { useI18n } from '../../lib/i18n';
import { tick } from '../../lib/sound';
import PrizeIcon from '../PrizeIcon';

const FILL: Record<Kind, [string, string]> = {
  discount: ['#ffffff', '#0b3b25'], voucher: ['#d81b6f', '#ffffff'], radiator: ['#f0641e', '#2a0e00'],
  consult: ['#1b5e3e', '#ffffff'], tea: ['#ffc83a', '#3a2600'], other: ['#dfe8d8', '#0b3b25'],
};
const R = 182;
const at = (deg: number, r: number) => { const a = ((deg - 90) * Math.PI) / 180; return `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`; };

export default function Wheel({ prizes, won, phase, disabled, onStart, onFinish }: GameProps) {
  const { t, lang } = useI18n();
  const reduced = useReducedMotion();
  const disc = useRef<SVGSVGElement>(null);
  const pointer = useRef<SVGSVGElement>(null);
  const finish = useRef(onFinish);
  finish.current = onFinish;
  const segments = useMemo(() => buildSegments(prizes, won), [prizes, won]);
  const step = 360 / (segments.length || 1);

  useEffect(() => {
    if (phase !== 'play' || !won) return;
    const hits = segments.flatMap((s, i) => (s.id === won.prize_id ? [i] : []));
    const target = stopAngle(hits[Math.floor(Math.random() * hits.length)], segments.length, 7, Math.random() - 0.5);
    let last = 0;
    const run = animate(0, target, {
      duration: reduced ? 0.4 : 6.2, ease: [0.1, 0.72, 0.12, 1],
      onUpdate: (v) => {
        disc.current!.style.transform = `rotate(${v}deg)`;
        const now = segmentAt(v, segments.length);
        if (now === last) return;
        last = now;
        tick();
        pointer.current?.animate([{ transform: 'rotate(-16deg)' }, { transform: 'rotate(0)' }], { duration: 130, easing: 'ease-out' });
      },
      onComplete: () => finish.current(),
    });
    return () => run.stop();
  }, [phase]);

  return (
    <div className="wheel" data-phase={phase}>
      <svg ref={disc} className="disc" viewBox="-210 -210 420 420" aria-hidden="true">
        <circle r="208" fill="#0b3b25" />
        <circle r="190" fill="#134d32" />
        {segments.map((s, i) => {
          const [bg, ink] = FILL[s.kind];
          const label = shortLabel(s.prize, lang, t);
          const big = label.length <= 4;
          return (
            <g key={i}>
              <path d={`M0 0L${at((i - 0.5) * step, R)}A${R} ${R} 0 0 1 ${at((i + 0.5) * step, R)}Z`} fill={s.kind === 'discount' && i % 4 === 0 ? '#eef9d2' : bg} stroke="#0b3b25" strokeWidth="1.500" />
              <g transform={`rotate(${i * step - 90}) translate(${R - 17} 0)`} fill={ink} color={ink}>
                {s.kind === 'radiator' && <PrizeIcon kind="radiator" x={-26} y={-13} width="26" height="26" transform="rotate(90 -13 0)" />}
                <text x={s.kind === 'radiator' ? -32 : 0} dy=".35em" textAnchor="end" fontSize={big ? 29 : label.length > 9 ? 16.500 : 20} fontWeight="800" letterSpacing="-.02em">{label}</text>
              </g>
            </g>
          );
        })}
        {segments.map((_, i) => { const [x, y] = at((i + 0.5) * step, 198).split(' '); return <circle key={i} cx={x} cy={y} r="5" fill={i % 2 ? '#ffc83a' : '#fff'} />; })}
      </svg>
      <svg ref={pointer} className="pointer" viewBox="0 0 60 74" aria-hidden="true">
        <path d="M30 73C8 52 2 34 10 12C24 12 30 22 30 34C30 22 36 12 50 12C58 34 52 52 30 73Z" fill="#d81b6f" stroke="#fff" strokeWidth="4" strokeLinejoin="round" />
        <path d="M30 34V62" stroke="#fff" strokeWidth="2.500" strokeLinecap="round" />
      </svg>
      <button type="button" className="hub" disabled={disabled} onClick={() => onStart()} aria-label={t.games.wheel.cta}>
        <svg viewBox="0 0 48 40" aria-hidden="true"><path d="M24 38C22 26 14 22 3 21C5 33 13 38 24 38Z" fill="#8bc53f" /><path d="M24 38C20 20 27 6 45 2C47 22 40 35 24 38Z" fill="#1b5e3e" /></svg>
      </button>
    </div>
  );
}
