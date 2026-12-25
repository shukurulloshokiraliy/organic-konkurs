import { useEffect, useState, type FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, LogOut } from 'lucide-react';
import Logo from '../../components/Logo';
import LangSwitch from '../../components/LangSwitch';
import { checkAdmin } from '../../lib/api';
import { useI18n } from '../../lib/i18n';
import { isConfigured, supabase } from '../../lib/supabase';
import Report from './Report';
import Prizes from './Prizes';
import SettingsTab from './SettingsTab';
import '../../styles/admin.css';

type Tab = 'report' | 'prizes' | 'settings';

export default function Admin() {
  const { t } = useI18n();
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [tab, setTab] = useState<Tab>('report');
  const qc = useQueryClient();

  useEffect(() => {
    document.title = `Organic Green: ${t.admin.title}`;
    void supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, [t]);

  const admin = useQuery({ queryKey: ['is-admin', session?.user.id], queryFn: checkAdmin, enabled: Boolean(session) });
  const logout = async () => { await supabase.auth.signOut(); qc.clear(); };

  if (session === undefined) return null;
  if (!session) return <Login />;

  return (
    <div className="admin">
      <header className="bar">
        <Logo />
        <nav>
          {admin.data && (['report', 'prizes', 'settings'] as Tab[]).map((k) => (
            <button key={k} aria-current={tab === k ? 'page' : undefined} onClick={() => setTab(k)}>{t.admin[k]}</button>
          ))}
        </nav>
        <LangSwitch />
        <a className="icon-btn" href="/" target="_blank" title={t.admin.openSite} aria-label={t.admin.openSite}><ExternalLink /></a>
        <button className="icon-btn" onClick={logout} title={t.admin.logout} aria-label={t.admin.logout}><LogOut /></button>
      </header>
      <main>
        {admin.isPending ? <p className="muted">{t.admin.loading}</p>
          : admin.isError ? <p className="error">{t.admin.failed}</p>
          : !admin.data ? <p className="error">{t.admin.notAdmin}</p>
          : tab === 'report' ? <Report /> : tab === 'prizes' ? <Prizes /> : <SettingsTab />}
      </main>
    </div>
  );
}

// Qisqa login (admin) Supabase'dagi admin@organicgreen.uz akkauntiga aylanadi.
const toEmail = (login: string) => {
  const v = login.trim().toLowerCase();
  return v.includes('@') ? v : `${v}@organicgreen.uz`;
};

function Login() {
  const { t } = useI18n();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const { error: err } = await supabase.auth.signInWithPassword({ email: toEmail(email), password });
    if (err) setError(err.code === 'invalid_credentials' || err.status === 400 ? t.admin.badLogin : t.admin.failed);
    setBusy(false);
  }

  return (
    <div className="admin login">
      <LangSwitch />
      <form onSubmit={submit}>
        <Logo />
        <h1>{t.admin.title}</h1>
        {!isConfigured && <p className="error">{t.admin.notConfigured}</p>}
        <label>{t.admin.email}<input type="text" autoCapitalize="none" autoCorrect="off" spellCheck={false} required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label>{t.admin.password}<input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn primary" disabled={busy}>{t.admin.login}</button>
      </form>
    </div>
  );
}
