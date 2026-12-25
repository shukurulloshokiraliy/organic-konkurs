import { useState } from 'react';
import type { Stats } from '../../lib/api';
import { useI18n } from '../../lib/i18n';

const H = 180;

function niceMax(v: number): number {
  if (v <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 4, 5, 8, 10].map((m) => m * p).find((m) => m >= v)!;
}

/** Ustunli grafik: yashil = kirgan odamlar, pushti = ishtirokchilar. */
export default function Chart({ stats }: { stats: Stats }) {
  const { t } = useI18n();
  const [hover, setHover] = useState<number | null>(null);
  const data = stats.series;
  const max = niceMax(Math.max(...data.map((d) => Math.max(d.visitors, d.participants))));
  const fmt = (s: string) => stats.unit === 'hour' ? s.slice(11, 16) : stats.unit === 'day' ? `${s.slice(8, 10)}.${s.slice(5, 7)}` : `${s.slice(5, 7)}.${s.slice(0, 4)}`;
  const every = Math.ceil(data.length / 8);
  const active = hover !== null ? data[hover] : undefined;

  return (
    <figure className="chart">
      <figcaption>
        <span><i style={{ background: 'var(--forest)' }} />{t.admin.chartVisitors}{active && <b>{active.visitors}</b>}</span>
        <span><i style={{ background: 'var(--pink)' }} />{t.admin.participants}{active && <b>{active.participants}</b>}</span>
        {active && <span className="muted">{fmt(active.t)}</span>}
      </figcaption>
      <div className="plot" style={{ height: H }} onMouseLeave={() => setHover(null)}>
        {[0, 0.5, 1].map((f) => <div key={f} className="grid" style={{ bottom: `${f * 100}%` }}><span>{max * f}</span></div>)}
        <div className="bars">
          {data.map((d, i) => (
            <button key={d.t} type="button" onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onClick={() => setHover(i)}
              aria-label={`${fmt(d.t)}. ${t.admin.chartVisitors}: ${d.visitors}. ${t.admin.participants}: ${d.participants}`}>
              <i style={{ height: `${(d.visitors / max) * 100}%`, background: 'var(--forest)' }} />
              <i style={{ height: `${(d.participants / max) * 100}%`, background: 'var(--pink)' }} />
            </button>
          ))}
        </div>
      </div>
      <div className="axis" aria-hidden="true">{data.map((d, i) => <span key={d.t}>{i % every === 0 && <em>{fmt(d.t)}</em>}</span>)}</div>
    </figure>
  );
}
