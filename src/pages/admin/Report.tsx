import { useDeferredValue, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Trash2 } from 'lucide-react';
import { deleteParticipant, getAllParticipants, getParticipants, getStats, setDelivered } from '../../lib/api';
import { downloadReport } from '../../lib/excel';
import { useI18n } from '../../lib/i18n';
import { formatDate, formatDateTime, today, toRange, type Period, type Preset } from '../../lib/period';
import { formatFull } from '../../lib/phone';
import Chart from './Chart';

const PAGE = 50;
const nf = (n: number) => n.toLocaleString('ru-RU');

export default function Report() {
  const { t } = useI18n();
  const a = t.admin;
  const qc = useQueryClient();
  const [period, setPeriod] = useState<Period>({ preset: 'week', from: today(), to: today() });
  const [search, setSearch] = useState('');
  const [prize, setPrize] = useState('');
  const [page, setPage] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const range = toRange(period);
  const term = useDeferredValue(search);
  const query = { ...range, search: term, prize };

  const stats = useQuery({ queryKey: ['stats', range], queryFn: () => getStats(range), placeholderData: keepPreviousData, refetchInterval: 60_000 });
  const list = useQuery({ queryKey: ['people', query, page], queryFn: () => getParticipants(query, page, PAGE), placeholderData: keepPreviousData, refetchInterval: 60_000 });

  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: ['people'] }), qc.invalidateQueries({ queryKey: ['stats'] }), qc.invalidateQueries({ queryKey: ['prizes'] })]);
  const fail = () => setError(a.failed);
  const deliver = useMutation({ mutationFn: (v: { id: string; on: boolean }) => setDelivered(v.id, v.on), onSuccess: refresh, onError: fail });
  const remove = useMutation({ mutationFn: deleteParticipant, onSuccess: refresh, onError: fail });

  const change = (p: Partial<Period>) => { setPeriod({ ...period, ...p }); setPage(0); };
  const label = period.preset === 'custom' ? `${formatDate(period.from)} – ${formatDate(period.to)}` : a[period.preset];

  async function excel() {
    setBusy(true);
    setError('');
    try {
      // Yuklash paytida yangi odam qo'shilsa, qatorlar surilib ketmasin
      const frozen = { ...range, to: range.to ?? new Date().toISOString() };
      const [rows, s] = await Promise.all([getAllParticipants({ ...frozen, search: term, prize }), getStats(frozen)]);
      await downloadReport(rows, s, label, t);
    } catch { fail(); } finally { setBusy(false); }
  }

  const s = stats.data;
  const rows = list.data?.rows ?? [];
  const pages = Math.max(1, Math.ceil((list.data?.total ?? 0) / PAGE));
  const max = Math.max(1, ...(s?.prizes ?? []).map((p) => p.n));

  return (
    <>
      <div className="filters">
        <div className="seg" role="group" aria-label={a.period}>
          {(['today', 'week', 'month', 'all', 'custom'] as Preset[]).map((p) => (
            <button key={p} aria-pressed={period.preset === p} onClick={() => change({ preset: p })}>{a[p]}</button>
          ))}
        </div>
        {period.preset === 'custom' && (
          <div className="dates">
            <label>{a.from}<input type="date" value={period.from} max={period.to} onChange={(e) => e.target.value && change({ from: e.target.value })} /></label>
            <label>{a.to}<input type="date" value={period.to} min={period.from} onChange={(e) => e.target.value && change({ to: e.target.value })} /></label>
          </div>
        )}
        <button className="btn primary push" onClick={excel} disabled={busy}><Download /> {busy ? a.preparing : a.excel}</button>
      </div>
      {(error || stats.isError || list.isError) && <p className="error" role="alert">{error || a.failed}</p>}

      <dl className="stats">
        <div className="main-stat"><dt>{a.visitors}</dt><dd>{s ? nf(s.visitors) : '–'}</dd></div>
        <div><dt>{a.visits}</dt><dd>{s ? nf(s.visits) : '–'}</dd></div>
        <div><dt>{a.participants}</dt><dd>{s ? nf(s.participants) : '–'}</dd></div>
        <div><dt>{a.conversion}</dt><dd>{s?.visitors ? `${Math.min(100, Math.round((s.participants / s.visitors) * 100))}%` : '–'}</dd></div>
      </dl>

      <div className="split">
        <section>
          <h2>{a.chart}</h2>
          {s && <Chart stats={s} />}
        </section>
        <section>
          <h2>{a.wonPrizes}</h2>
          {s?.prizes.length ? (
            <ul className="won-list">
              {s.prizes.map((p) => (
                <li key={`${p.name}${p.is_win}`}><span>{p.name}</span><b>{nf(p.n)}</b><i style={{ width: `${(p.n / max) * 100}%` }} /></li>
              ))}
            </ul>
          ) : <p className="muted">{a.empty}</p>}
        </section>
      </div>

      <section>
        <div className="filters">
          <h2>{a.participants}</h2>
          <input className="push" type="search" placeholder={a.search} aria-label={a.search} value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} />
          <select aria-label={a.colPrize} value={prize} onChange={(e) => { setPrize(e.target.value); setPage(0); }}>
            <option value="">{a.allPrizes}</option>
            {[...new Set([...(s?.prizes ?? []).map((p) => p.name), ...(prize ? [prize] : [])])].map((n) => <option key={n}>{n}</option>)}
          </select>
        </div>
        {rows.length ? (
          <div className="table-wrap">
            <table>
              <thead><tr><th>{a.colDate}</th><th>{a.colName}</th><th>{a.colPhone}</th><th>{a.colPrize}</th><th>{a.colCode}</th><th>{a.colStatus}</th><th><span className="sr">{a.del}</span></th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="num">{formatDateTime(r.created_at)}</td>
                    <td className="strong">{r.name}</td>
                    <td className="num"><a href={`tel:+${r.phone}`}>{formatFull(r.phone)}</a></td>
                    <td>{r.prize_name}</td>
                    <td className="num">{r.code}</td>
                    <td>{r.is_win ? (
                      <label className="check"><input type="checkbox" checked={r.is_delivered} disabled={deliver.isPending} onChange={(e) => deliver.mutate({ id: r.id, on: e.target.checked })} />{r.is_delivered ? a.statusDone : a.statusWait}</label>
                    ) : <span className="muted">{a.statusNone}</span>}</td>
                    <td><button className="icon-btn" aria-label={`${a.del}: ${r.name}`} title={a.del} onClick={() => confirm(a.delPerson(r.name)) && remove.mutate(r.id)}><Trash2 /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="muted empty">{list.isPending ? a.loading : a.empty}</p>}
        {pages > 1 && (
          <div className="pager">
            <button className="btn" disabled={page === 0} onClick={() => setPage(page - 1)}>{a.prev}</button>
            <span>{a.page(page + 1, pages)}</span>
            <button className="btn" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>{a.next}</button>
          </div>
        )}
      </section>
    </>
  );
}
