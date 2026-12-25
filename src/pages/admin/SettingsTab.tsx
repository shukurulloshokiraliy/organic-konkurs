import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getPrizes, getSettings, saveSettings, type Game } from '../../lib/api';
import { useI18n } from '../../lib/i18n';

export default function SettingsTab() {
  const { t } = useI18n();
  const a = t.admin;
  const qc = useQueryClient();
  const settings = useQuery({ queryKey: ['settings'], queryFn: getSettings });
  const prizes = useQuery({ queryKey: ['prizes'], queryFn: getPrizes });
  const save = useMutation({ mutationFn: saveSettings, onSuccess: () => qc.invalidateQueries({ queryKey: ['settings'] }) });

  if (settings.isPending) return <p className="muted">{a.loading}</p>;
  if (settings.isError) return <p className="error">{a.failed}</p>;
  const s = settings.data;
  const expired = s.ends_at !== null && new Date(s.ends_at) <= new Date();
  const live = s.is_open && !expired;
  const canOpen = Boolean(prizes.data?.some((p) => p.is_active));
  // Bazada kun oxiri (Toshkent) saqlanadi
  const day = s.ends_at ? new Date(new Date(s.ends_at).getTime() + 5 * 3600_000).toISOString().slice(0, 10) : '';

  return (
    <section className="settings">
      <div className="state" data-open={live}>
        <h2>{live ? a.contestOpen : a.contestClosed}</h2>
        <p>{live ? a.openHint : a.closedHint}</p>
        <button className={`btn ${live ? '' : 'primary'}`} disabled={save.isPending || (!live && !canOpen)}
          onClick={() => save.mutate(live ? { is_open: false } : { is_open: true, ...(expired ? { ends_at: null } : {}) })}>
          {live ? a.close : a.open}
        </button>
        {!live && prizes.isSuccess && !canOpen && <p className="muted">{a.needPrize}</p>}
      </div>
      <fieldset className="game-pick" disabled={save.isPending}>
        <legend>{a.game}</legend>
        <div className="seg">
          {(['wheel', 'boxes', 'sprout'] as Game[]).map((g) => (
            <button key={g} type="button" aria-pressed={s.game === g} onClick={() => save.mutate({ game: g })}>{a.gameNames[g]}</button>
          ))}
        </div>
        <small>{a.gameHint}</small>
      </fieldset>
      <label className="narrow">{a.endsAt}
        <input type="date" value={day} disabled={save.isPending}
          onChange={(e) => save.mutate({ ends_at: e.target.value ? `${e.target.value}T23:59:59+05:00` : null })} />
        <small>{a.endsHint}</small>
      </label>
      <div>
        <label className="check"><input type="checkbox" checked={s.unique_name} disabled={save.isPending} onChange={(e) => save.mutate({ unique_name: e.target.checked })} />{a.uniqueName}</label>
        <small>{a.uniqueNameHint}</small>
      </div>
      <p role="status">{save.isSuccess && a.saved}</p>
      {save.isError && <p className="error" role="alert">{a.failed}</p>}
    </section>
  );
}
