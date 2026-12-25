import { LANGS, useI18n } from '../lib/i18n';

export default function LangSwitch() {
  const { lang, setLang } = useI18n();
  return (
    <div className="lang">
      {LANGS.map((l) => (
        <button key={l.id} type="button" aria-pressed={lang === l.id} aria-label={l.full} onClick={() => setLang(l.id)}>{l.label}</button>
      ))}
    </div>
  );
}
