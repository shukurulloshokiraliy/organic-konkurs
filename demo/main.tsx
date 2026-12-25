import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import '@fontsource-variable/geologica/wght.css';
import '../src/styles/base.css';
import { I18nProvider } from '../src/lib/i18n';
import Contest from '../src/pages/Contest';
import { pickGame, resetMine } from './api';
import Admin from '../src/pages/admin/Admin';

window.confirm = () => true; // namuna oynasida confirm ishlamaydi
const client = new QueryClient();
const TABS = [['wheel', '1. Baraban'], ['boxes', '2. Qutilar'], ['sprout', '3. Nihol'], ['admin', 'Admin']] as const;
type View = (typeof TABS)[number][0];
const fromHash = (): View => TABS.find(([id]) => `#${id}` === location.hash)?.[0] ?? 'wheel';
function Demo() {
  const [view, setView] = useState<View>(() => { const v = fromHash(); if (v !== 'admin') pickGame(v); return v; });
  const [run, setRun] = useState(0);
  const show = (v: View) => {
    if (v !== 'admin') { pickGame(v); resetMine(); }
    history.replaceState(null, '', `#${v}`);
    client.clear(); setRun(run + 1); setView(v); window.scrollTo(0, 0);
  };
  return (
    <>
      <nav className="demo-bar">{TABS.map(([id, label]) => <button key={id} aria-pressed={view === id} onClick={() => show(id)}>{label}</button>)}</nav>
      {view === 'admin' ? <Admin key={run} /> : <Contest key={run} />}
      <p className="demo-note">Namuna. Ma'lumot saqlanmaydi, admindagi odamlar o'ylab topilgan, Excel esa faqat haqiqiy saytda yuklanadi. Qayta o'ynash uchun tepadagi tugmani bosing.</p>
    </>
  );
}
createRoot(document.getElementById('root')!).render(<QueryClientProvider client={client}><I18nProvider><Demo /></I18nProvider></QueryClientProvider>);
