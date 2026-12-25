import { useState } from 'react';
import { motion } from 'motion/react';
import type { DrawResult } from '../lib/api';
import { useI18n } from '../lib/i18n';
import { formatLocal } from '../lib/phone';
import { prizeName, splitName } from '../lib/prizeName';
import { TELEGRAM } from '../lib/contacts';
import { Send } from './icons';
import PrizeIcon from './PrizeIcon';

export default function Ticket({ result }: { result: DrawResult }) {
  const { t, lang } = useI18n();
  const [copied, setCopied] = useState(false);
  const [name, note] = splitName(prizeName(result, lang));
  const copy = () => navigator.clipboard?.writeText(result.code).then(() => setCopied(true), () => undefined);

  if (!result.is_win) {
    return (
      <div className="ticket lose">
        {result.already && <p>{t.againTitle}</p>}
        <h2>{t.loseTitle(result.name)}</h2>
        <p>{t.loseText}</p>
        <a className="go" href={TELEGRAM} target="_blank" rel="noreferrer"><Send /> Telegram</a>
      </div>
    );
  }
  return (
    <motion.article className="ticket" data-kind={result.kind} initial={result.already ? false : { scale: 0.82, rotate: -4, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 190, damping: 16 }}>
      <div className="ticket-top">
        <p>{result.already ? t.againTitle : t.winTitle(result.name)}</p>
        <PrizeIcon kind={result.kind} />
        <h2>{name}</h2>
        {note && <p>{note}</p>}
      </div>
      <div className="ticket-code">
        <div><span>{t.code}</span><b>{result.code}</b></div>
        <button type="button" className="ghost" onClick={copy}>{copied ? t.copied : t.copy}</button>
        <p>{t.winNext(`+998 ${formatLocal(result.phone.slice(3))}`)} {t.keep}</p>
        {result.kind === 'radiator' && <a href="https://alo-iqlim.uz" target="_blank" rel="noreferrer">{t.radiators}</a>}
      </div>
    </motion.article>
  );
}
