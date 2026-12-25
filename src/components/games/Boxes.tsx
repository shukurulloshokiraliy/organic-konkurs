import { useEffect, useRef } from 'react';
import { motion, useAnimationControls, useReducedMotion } from 'motion/react';
import { shortLabel, type GameProps } from '../../lib/games';
import { useI18n } from '../../lib/i18n';
import { pop, rattle } from '../../lib/sound';
import PrizeIcon from '../PrizeIcon';

const LOOKS = [
  { box: '#1b5e3e', side: '#124730', lid: '#23754e', ribbon: '#ffc83a' },
  { box: '#d81b6f', side: '#ad1257', lid: '#ea3a88', ribbon: '#ffffff' },
  { box: '#ffc83a', side: '#e5a812', lid: '#ffd769', ribbon: '#1b5e3e' },
];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function Boxes({ won, phase, disabled, choice, onStart, onFinish }: GameProps) {
  const { t } = useI18n();
  return (
    <div className="boxes" data-phase={phase}>
      {LOOKS.map((look, i) => (
        <Box key={i} n={i} look={look} label={t.boxAria(i + 1)} won={won} disabled={disabled}
          open={phase === 'play' && choice === i} opened={phase === 'done' && choice === i} away={phase !== 'idle' && choice !== i}
          onPick={() => onStart(i)} onFinish={onFinish} />
      ))}
    </div>
  );
}

interface BoxProps {
  n: number; look: (typeof LOOKS)[number]; label: string; won: GameProps['won']; disabled: boolean;
  open: boolean; opened: boolean; away: boolean; onPick: () => void; onFinish: () => void;
}
function Box({ n, look, label, won, disabled, open, opened, away, onPick, onFinish }: BoxProps) {
  const { t, lang } = useI18n();
  const reduced = useReducedMotion();
  const body = useAnimationControls(), lid = useAnimationControls(), gift = useAnimationControls(), glow = useAnimationControls();
  const finish = useRef(onFinish);
  finish.current = onFinish;

  useEffect(() => {
    if (!open) return;
    let live = true;
    void (async () => {
      for (let i = 0; i < (reduced ? 0 : 3) && live; i++) {
        rattle();
        await body.start({ rotate: [0, -5 - i * 2, 5 + i * 2, -3, 0], y: [0, -6 - i * 5, 0], transition: { duration: 0.42 } });
        await wait(170 - i * 50);
      }
      if (!live) return;
      pop();
      void lid.start({ y: -150, x: 70, rotate: 50, opacity: 0, transition: { duration: 0.75, ease: [0.15, 0.7, 0.3, 1] } });
      void glow.start({ opacity: 1, scaleY: 1, transition: { duration: 0.35 } });
      await gift.start({ y: -70, scale: 1, opacity: 1, transition: { type: 'spring', stiffness: 170, damping: 13 } });
      if (live) finish.current();
    })();
    return () => { live = false; };
  }, [open]);

  const text = won ? shortLabel(won, lang, t) : '';
  return (
    <motion.button type="button" className="box" style={{ zIndex: open || opened ? 2 : 1, ['--n' as string]: n }} disabled={disabled} aria-label={label} onClick={onPick}
      animate={{ opacity: away ? 0.28 : 1, scale: open || opened ? 1.12 : away ? 0.86 : 1 }} whileTap={disabled ? undefined : { scale: 0.94 }}>
      <svg viewBox="0 0 200 220" aria-hidden="true">
        <ellipse cx="100" cy="207" rx="82" ry="9" fill="#0b3b25" opacity=".22" />
        <motion.g animate={body} style={{ transformOrigin: '100px 206px' }}>
          <path d="M32 94H168V104H32Z" fill="#06271a" />
          <motion.path animate={glow} initial={{ opacity: 0, scaleY: 0.2 }} style={{ transformOrigin: '100px 100px' }} d="M40 98L10 14H190L160 98Z" fill="#fffbe0" fillOpacity=".7" />
          <motion.g animate={gift} initial={{ y: 40, scale: 0.4, opacity: 0 }} style={{ transformOrigin: '100px 110px' }}>
            <circle cx="100" cy="110" r="52" fill="#fff" stroke={look.box === '#ffc83a' ? '#1b5e3e' : look.box} strokeWidth="6" />
            {won && <g color="#0b3b25" fill="#0b3b25"><PrizeIcon kind={won.kind} x="82" y="68" width="36" height="36" />
              <text x="100" y="132" textAnchor="middle" fontWeight="800" fontSize={text.length <= 4 ? 30 : text.length > 9 ? 13 : 18}>{text}</text></g>}
          </motion.g>
          <path d="M26 98H174V198A7 7 0 0 1 167 205H33A7 7 0 0 1 26 198Z" fill={look.box} />
          <path d="M136 98H174V198A7 7 0 0 1 167 205H136Z" fill={look.side} />
          <path d="M86 98H114V205H86Z" fill={look.ribbon} />
          <motion.g animate={lid} style={{ transformOrigin: '100px 90px' }}>
            <rect x="16" y="68" width="168" height="36" rx="7" fill={look.lid} />
            <path d="M16 94H184V97A7 7 0 0 1 177 104H23A7 7 0 0 1 16 97Z" fill={look.side} opacity=".55" />
            <path d="M86 68H114V104H86Z" fill={look.ribbon} />
            <path d="M100 68C92 40 66 26 36 32C42 58 68 74 100 68Z" fill={look.ribbon} />
            <path d="M100 68C104 34 128 14 164 18C164 50 138 74 100 68Z" fill={look.ribbon} />
            <path d="M100 68C84 58 66 46 50 40M100 68C114 48 132 34 150 28" fill="none" stroke={look.side} strokeWidth="2.500" strokeLinecap="round" opacity=".6" />
          </motion.g>
        </motion.g>
      </svg>
    </motion.button>
  );
}
