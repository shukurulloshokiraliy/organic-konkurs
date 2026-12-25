import { useEffect, useRef, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { DrawError } from '../lib/api';
import { useI18n } from '../lib/i18n';
import { formatLocal, localDigits } from '../lib/phone';

interface Props { title: string; open: boolean; onClose: () => void; onSubmit: (name: string, phone: string) => Promise<DrawError | null> }

const words = (s: string) => s.trim().split(/\s+/).filter((w) => w.replace(/[^\p{L}]/gu, '').length >= 2).length;

/** Telefonda pastdan, katta ekranda o'rtada ochiladigan forma. */
export default function EntrySheet({ title, open, onClose, onSubmit }: Props) {
  const { t } = useI18n();
  const dialog = useRef<HTMLDialogElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const phoneInput = useRef<HTMLInputElement>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<DrawError | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const d = dialog.current!;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  // iOS klaviaturasi formani yopib qo'ymasin
  useEffect(() => {
    const vv = window.visualViewport;
    if (!open || !vv) return;
    const fit = () => dialog.current?.style.setProperty('--kb', `${Math.max(0, window.innerHeight - vv.height - vv.offsetTop)}px`);
    fit();
    vv.addEventListener('resize', fit);
    vv.addEventListener('scroll', fit);
    return () => { vv.removeEventListener('resize', fit); vv.removeEventListener('scroll', fit); };
  }, [open]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (words(name) < 2) { setError('bad_name'); nameInput.current?.focus(); return; }
    if (phone.length !== 9) { setError('bad_phone'); phoneInput.current?.focus(); return; }
    setError(null);
    setBusy(true);
    setError(await onSubmit(name.trim(), `998${phone}`));
    setBusy(false);
  }

  return (
    <dialog ref={dialog} className="sheet" aria-labelledby="sheet-title" onClose={onClose}
      onCancel={(e) => { if (busy) e.preventDefault(); }} onClick={(e) => { if (e.target === dialog.current && !busy) onClose(); }}>
      <form onSubmit={submit} noValidate>
        <div className="sheet-head">
          <h2 id="sheet-title" tabIndex={-1} autoFocus>{title}</h2>
          <button type="button" className="round" aria-label={t.closeSheet} disabled={busy} onClick={onClose}><X /></button>
        </div>
        <p>{t.sheetText}</p>
        <label htmlFor="name">{t.name}</label>
        <input id="name" ref={nameInput} value={name} maxLength={60} autoComplete="name" placeholder={t.namePh} disabled={busy}
          aria-invalid={error === 'bad_name' || error === 'already_name'} aria-describedby={error ? 'form-error' : undefined}
          onChange={(e) => { setName(e.target.value); setError(null); }} />
        <label htmlFor="phone">{t.phone}</label>
        <div className="tel" data-invalid={error === 'bad_phone' || error === 'already' || undefined}>
          <span>+998</span>
          <input id="phone" ref={phoneInput} type="tel" inputMode="tel" autoComplete="tel" placeholder="90 123 45 67" value={formatLocal(phone)} disabled={busy}
            aria-invalid={error === 'bad_phone' || error === 'already'} aria-describedby={error ? 'form-error' : undefined}
            onChange={(e) => { setPhone(localDigits(e.target.value)); setError(null); }} />
        </div>
        {error && <p className="error" id="form-error" role="alert">{t.errors[error]}</p>}
        <button className="go" disabled={busy}>{busy ? t.checking : t.submit}</button>
        <p className="consent">{t.consent}</p>
      </form>
    </dialog>
  );
}
