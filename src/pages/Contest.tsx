import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import confetti from 'canvas-confetti';
import { Volume2, VolumeX } from 'lucide-react';
import EntrySheet from '../components/EntrySheet';
import LangSwitch from '../components/LangSwitch';
import Logo from '../components/Logo';
import PrizeIcon from '../components/PrizeIcon';
import Ticket from '../components/Ticket';
import { Phone, Send } from '../components/icons';
import Boxes from '../components/games/Boxes';
import Sprout from '../components/games/Sprout';
import Wheel from '../components/games/Wheel';
import { drawPrize, getContest, getMyResult, trackVisit, type DrawError, type DrawResult } from '../lib/api';
import { SITE, TEL, TELEGRAM, TEL_TEXT } from '../lib/contacts';
import { groupPrizes, type Phase } from '../lib/games';
import { useI18n } from '../lib/i18n';
import { formatDateTime } from '../lib/period';
import { fanfare, setSound, soundOn, unlockSound } from '../lib/sound';
import '../styles/contest.css';

const GAMES = { wheel: Wheel, boxes: Boxes, sprout: Sprout };
const party = () => {
  const fire = confetti.create(undefined, { resize: true, useWorker: false });
  const base = { disableForReducedMotion: true, colors: ['#d81b6f', '#ffc83a', '#1b5e3e', '#ffffff', '#f0641e'], ticks: 220, scalar: 1.1 };
  void fire({ ...base, particleCount: 90, spread: 75, startVelocity: 48, origin: { x: 0.5, y: 0.75 } });
  void fire({ ...base, particleCount: 45, angle: 60, spread: 60, origin: { x: 0, y: 0.7 } });
  void fire({ ...base, particleCount: 45, angle: 120, spread: 60, origin: { x: 1, y: 0.7 } });
};

export default function Contest() {
  const { t, lang } = useI18n();
  const contest = useQuery({ queryKey: ['contest'], queryFn: getContest, staleTime: Infinity, refetchOnWindowFocus: false });
  const mine = useQuery({ queryKey: ['mine'], queryFn: getMyResult, staleTime: Infinity, refetchOnWindowFocus: false });
  const [phase, setPhase] = useState<Phase>('idle');
  const [sheet, setSheet] = useState(false);
  const [choice, setChoice] = useState(0);
  const [result, setResult] = useState<DrawResult | null>(null);
  const [shown, setShown] = useState(false);
  const [sound, toggle] = useState(soundOn);
  const panel = useRef<HTMLDivElement>(null);

  const prizes = contest.data?.prizes ?? [];
  const game = contest.data?.game ?? 'wheel';
  const Game = GAMES[game];
  const g = t.games[game];
  const groups = groupPrizes(prizes, lang, t);
  const left = groups.reduce((s, x) => s + x.left, 0), stock = groups.reduce((s, x) => s + x.stock, 0);
  const counted = prizes.every((p) => !p.is_win || p.stock !== null);
  const available = prizes.some((p) => p.left !== 0);
  const open = Boolean(contest.data?.is_open && available);
  const ticket = shown ? result : phase === 'idle' ? mine.data ?? null : null;

  useEffect(() => { void trackVisit(lang); }, []); // faqat sahifa ochilganda
  useEffect(() => { document.title = `${g.title} | Organic Green`; }, [g]);

  function start(i = 0) {
    if (phase !== 'idle') return;
    unlockSound();
    setChoice(i);
    setSheet(true);
  }

  async function submit(name: string, phone: string): Promise<DrawError | null> {
    unlockSound();
    const res = await drawPrize(name, phone, lang);
    if ('error' in res) {
      if (res.error === 'closed' || res.error === 'no_prizes') void contest.refetch();
      return res.error;
    }
    setResult(res);
    setSheet(false);
    if (res.already) { setPhase('done'); setShown(true); return null; }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    // Forma yopilib, sahna ko'ringandan keyin o'yin boshlanadi
    setTimeout(() => setPhase('play'), 380);
    return null;
  }

  function finished() {
    setPhase('done');
    if (result?.is_win) { fanfare(); party(); }
    setTimeout(() => { setShown(true); setTimeout(() => panel.current?.focus({ preventScroll: true }), 50); }, 1500);
  }

  const loading = contest.isPending || mine.isPending;
  const failed = contest.isError || mine.isError;

  return (
    <div className="page" data-game={game}>
      <header className="top">
        <a href={SITE} aria-label="Organic Green"><Logo /></a>
        <button type="button" className="round" aria-pressed={sound} aria-label={t.sound} onClick={() => { unlockSound(); setSound(!sound); toggle(!sound); }}>{sound ? <Volume2 /> : <VolumeX />}</button>
        <LangSwitch />
      </header>

      <main className="hero" data-ticket={ticket ? true : undefined}>
        {ticket ? (
          <div ref={panel} tabIndex={-1} className="panel" aria-live="polite"><Ticket result={ticket} /></div>
        ) : loading ? (
          <div className="wait" role="status"><span className="sr">{t.checking}</span></div>
        ) : failed ? (
          <div className="notice"><p>{t.loadError}</p><button className="go" onClick={() => { void contest.refetch(); void mine.refetch(); }}>{t.retry}</button></div>
        ) : !open && phase === 'idle' ? (
          <>
            <div className="intro">
              <h1>{contest.data.is_open ? t.soldOutTitle : contest.data.ended ? t.endedTitle : t.soonTitle}</h1>
              <p>{contest.data.ended || contest.data.is_open ? t.endedText : t.closedText}</p>
            </div>
            {/* Yopiq paytda o'yin faqat ko'rinadi, bosilmaydi */}
            {prizes.length > 0 && <div className="stage" inert><Game prizes={prizes} won={null} phase="idle" choice={0} disabled onStart={start} onFinish={finished} /></div>}
            <div className="action"><a className="go" href={TELEGRAM} target="_blank" rel="noreferrer"><Send /> Telegram</a></div>
          </>
        ) : (
          <>
            <div className="intro"><h1>{g.title}</h1><p>{g.lead}</p></div>
            <div className="stage"><Game prizes={prizes} won={result} phase={phase} choice={choice} disabled={phase !== 'idle'} onStart={start} onFinish={finished} /></div>
            <div className="action">
              {game === 'wheel' && <button className="go" disabled={phase !== 'idle'} onClick={() => start()}>{phase === 'idle' ? g.cta : g.busy}</button>}
              {game === 'boxes' && <p className="hint">{phase === 'idle' ? g.cta : g.busy}</p>}
              {counted && stock > 0 && <p className="left">{t.left(left, stock)}</p>}
            </div>
          </>
        )}
      </main>

      {groups.length > 0 && (
        <section className="prizes">
          <h2>{t.prizes}</h2>
          <p>{prizes.some((p) => !p.is_win) ? t.someWin : t.allWin}</p>
          <ul>
            {groups.map((x, i) => (
              <li key={i} data-kind={x.kind} data-gone={x.left === 0 && counted || undefined}>
                <PrizeIcon kind={x.kind} />
                <div><h3>{x.kind === 'other' ? x.range : t.kinds[x.kind].title(x.range)}</h3><p>{t.kinds[x.kind].text}</p></div>
                {counted && <b>{x.left ? t.pcs(x.left) : t.gone}</b>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="rules">
        <h2>{t.rulesTitle}</h2>
        <ul>{t.rules.map((r) => <li key={r}>{r}</li>)}{contest.data?.ends_at && !contest.data.ended && <li>{t.until(formatDateTime(contest.data.ends_at).slice(0, 10))}</li>}</ul>
        <details><summary>{t.privacyTitle}</summary>{t.privacy.map((p) => <p key={p}>{p}</p>)}</details>
      </section>

      <footer>
        <Logo />
        <a href={`tel:${TEL}`}><Phone /> {TEL_TEXT}</a>
        <a href={TELEGRAM} target="_blank" rel="noreferrer"><Send /> Telegram</a>
        <a href={SITE}>{t.site}</a>
      </footer>

      <EntrySheet title={g.sheet} open={sheet} onClose={() => setSheet(false)} onSubmit={submit} />
    </div>
  );
}
