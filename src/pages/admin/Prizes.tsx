import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { deletePrize, getPrizes, savePrize, type Kind, type Prize, type PrizeInput } from '../../lib/api';
import { useI18n } from '../../lib/i18n';
import { toCyrillic } from '../../lib/translit';

type Row = Prize & { won: number };
const BLANK: PrizeInput = { kind: 'other', name_uz: '', name_cyr: null, name_ru: null, weight: 10, stock: null, is_win: true, is_active: true, sort: 0 };
const KINDS: Kind[] = ['discount', 'voucher', 'radiator', 'consult', 'tea', 'other'];
/** Bazadagi live_prizes.chance bilan bir xil hisob. */
const chance = (p: Row) => p.weight * (p.stock ? (p.stock - p.won) / p.stock : 1);
const inDraw = (p: Row) => p.is_active && (p.stock === null || p.stock > p.won);

export default function Prizes() {
  const { t } = useI18n();
  const a = t.admin;
  const qc = useQueryClient();
  const prizes = useQuery({ queryKey: ['prizes'], queryFn: getPrizes });
  const [editing, setEditing] = useState<Row | 'new' | null>(null);
  const remove = useMutation({ mutationFn: deletePrize, onSuccess: () => qc.invalidateQueries({ queryKey: ['prizes'] }) });

  if (prizes.isPending) return <p className="muted">{a.loading}</p>;
  if (prizes.isError) return <p className="error">{a.failed}</p>;
  const total = prizes.data.filter(inDraw).reduce((s, p) => s + chance(p), 0);

  return (
    <section>
      <div className="filters">
        <h2>{a.prizes}</h2>
        <button className="btn primary push" onClick={() => setEditing('new')}><Plus /> {a.addPrize}</button>
      </div>
      {remove.isError && <p className="error" role="alert">{a.failed}</p>}
      {!prizes.data.length ? <p className="muted empty">{a.noPrizes}</p> : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>{a.colPrize}</th><th>{a.chance}</th><th>{a.count}</th><th>{a.left}</th><th>{a.colStatus}</th><th><span className="sr">{a.edit}</span></th></tr></thead>
            <tbody>
              {prizes.data.map((p) => (
                <tr key={p.id} data-off={!inDraw(p) || undefined}>
                  <td><span className="strong">{p.name_uz}</span><br /><span className="muted">{p.name_cyr || toCyrillic(p.name_uz)}{p.name_ru ? ` / ${p.name_ru}` : ''}</span></td>
                  <td className="num">{inDraw(p) && total ? `${((chance(p) / total) * 100).toLocaleString('ru-RU', { maximumFractionDigits: 2 })}%` : '–'}</td>
                  <td className="num">{p.stock ?? a.unlimited}</td>
                  <td className="num">{p.stock === null ? '–' : Math.max(0, p.stock - p.won)}</td>
                  <td>{!p.is_active ? a.inactive : !inDraw(p) ? a.soldOut : p.is_win ? a.active : a.statusNone}</td>
                  <td className="actions">
                    <button className="icon-btn" title={a.edit} aria-label={`${a.edit}: ${p.name_uz}`} onClick={() => setEditing(p)}><Pencil /></button>
                    <button className="icon-btn" title={a.del} aria-label={`${a.del}: ${p.name_uz}`} onClick={() => confirm(a.delPrize(p.name_uz)) && remove.mutate(p.id)}><Trash2 /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && <Editor row={editing === 'new' ? null : editing} nextSort={prizes.data.length + 1} onClose={() => setEditing(null)} />}
    </section>
  );
}

function Editor({ row, nextSort, onClose }: { row: Row | null; nextSort: number; onClose: () => void }) {
  const { t } = useI18n();
  const a = t.admin;
  const qc = useQueryClient();
  const dialog = useRef<HTMLDialogElement>(null);
  const [f, setF] = useState<PrizeInput>(() => {
    if (!row) return { ...BLANK, sort: nextSort };
    const { id: _id, won: _won, created_at: _c, ...rest } = row as Row & { created_at?: string };
    return rest;
  });
  const [weight, setWeight] = useState(String(f.weight));
  const [stock, setStock] = useState(f.stock === null ? '' : String(f.stock));
  const save = useMutation({
    mutationFn: (p: PrizeInput) => savePrize(row?.id ?? null, p),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['prizes'] }); onClose(); },
  });
  useEffect(() => { const d = dialog.current; if (d && !d.open) d.showModal(); }, []);

  function submit(e: FormEvent) {
    e.preventDefault();
    save.mutate({
      ...f, name_uz: f.name_uz.trim(), name_cyr: f.name_cyr?.trim() || null, name_ru: f.name_ru?.trim() || null,
      weight: Number(weight), stock: stock === '' ? null : Number(stock),
    });
  }

  return (
    <dialog ref={dialog} onClose={onClose}>
      <form onSubmit={submit}>
        <h2>{row ? a.editPrize : a.addPrize}</h2>
        <label>{a.nameUz}<input required maxLength={80} value={f.name_uz} onChange={(e) => setF({ ...f, name_uz: e.target.value })} /><small>{a.nameHint}</small></label>
        <label>{a.nameCyr}<input maxLength={80} placeholder={toCyrillic(f.name_uz)} value={f.name_cyr ?? ''} onChange={(e) => setF({ ...f, name_cyr: e.target.value })} /><small>{a.cyrHint}</small></label>
        <label>{a.nameRu}<input maxLength={80} value={f.name_ru ?? ''} onChange={(e) => setF({ ...f, name_ru: e.target.value })} /><small>{a.ruHint}</small></label>
        <label>{a.kind}<select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as Kind })}>{KINDS.map((k) => <option key={k} value={k}>{t.kinds[k].short}</option>)}</select></label>
        <div className="two">
          <label>{a.weight}<input type="number" required min={1} max={100000} step={1} value={weight} onChange={(e) => setWeight(e.target.value)} /></label>
          <label>{a.stock}<input type="number" min={0} step={1} value={stock} onChange={(e) => setStock(e.target.value)} /><small>{a.stockHint}</small></label>
        </div>
        <small>{a.weightHint}</small>
        <label className="check"><input type="checkbox" checked={f.is_active} onChange={(e) => setF({ ...f, is_active: e.target.checked })} />{a.active}</label>
        <label className="check"><input type="checkbox" checked={f.is_win} onChange={(e) => setF({ ...f, is_win: e.target.checked })} />{a.isWin}</label>
        <small>{a.isWinHint}</small>
        <label className="narrow">{a.order}<input type="number" step={1} value={f.sort} onChange={(e) => setF({ ...f, sort: Number(e.target.value) })} /></label>
        {save.isError && <p className="error" role="alert">{a.failed}</p>}
        <div className="dialog-actions">
          <button type="button" className="btn" onClick={onClose}>{a.cancel}</button>
          <button className="btn primary" disabled={save.isPending}>{a.save}</button>
        </div>
      </form>
    </dialog>
  );
}
