import { isConfigured, supabase } from './supabase';
import { visitorId } from './storage';
import type { Lang } from './i18n';

export type Kind = 'discount' | 'voucher' | 'radiator' | 'consult' | 'tea' | 'other';
export type Game = 'wheel' | 'boxes' | 'sprout';
export interface PublicPrize { id: string; kind: Kind; name_uz: string; name_cyr: string | null; name_ru: string | null; is_win: boolean; stock: number | null; left: number | null }
export interface Contest { is_open: boolean; ended: boolean; ends_at: string | null; game: Game; prizes: PublicPrize[] }
export interface DrawResult {
  already: boolean; prize_id: string | null; kind: Kind; is_win: boolean; code: string; name: string; phone: string;
  name_uz: string; name_cyr: string | null; name_ru: string | null;
}
export type DrawError = 'bad_name' | 'bad_phone' | 'too_many' | 'already' | 'already_name' | 'closed' | 'no_prizes' | 'network';

export interface Prize extends Omit<PublicPrize, 'left'> { weight: number; is_active: boolean; sort: number }
export interface Participant {
  id: string; code: string; name: string; phone: string; prize_id: string | null; prize_name: string;
  is_win: boolean; is_delivered: boolean; created_at: string;
}
export interface Stats {
  unit: 'hour' | 'day' | 'month'; visitors: number; visits: number; participants: number;
  series: { t: string; visitors: number; participants: number }[];
  prizes: { name: string; is_win: boolean; n: number }[];
}
export interface Range { from: string | null; to: string | null }

export { prizeName } from './prizeName';

function unwrap<T>({ data, error }: { data: T | null; error: { message: string } | null }): T {
  if (error) throw new Error(error.message);
  return data as T;
}

// ---------- Mijoz ----------
// Baza hali ulanmagan bo'lsa, sahifa "hali boshlanmagan" holatida turadi
export const getContest = async () => !isConfigured ? ({ is_open: false, ended: false, ends_at: null, game: 'wheel', prizes: [] } as Contest) : unwrap<Contest>(await supabase.rpc('get_contest'));

export const getMyResult = async () => !isConfigured ? null : unwrap<DrawResult | null>(await supabase.rpc('my_result', { p_visitor: visitorId() }));

export const trackVisit = (lang: Lang) =>
  supabase.rpc('track_visit', { p_visitor: visitorId(), p_lang: lang }).then(() => undefined, () => undefined);

export async function drawPrize(name: string, phone: string, lang: Lang): Promise<DrawResult | { error: DrawError }> {
  try {
    const { data, error } = await supabase.rpc('draw_prize', { p_name: name, p_phone: phone, p_lang: lang, p_visitor: visitorId() });
    if (error) return { error: 'network' };
    return data as DrawResult | { error: DrawError };
  } catch {
    return { error: 'network' };
  }
}

// ---------- Admin ----------
export const checkAdmin = async () => unwrap<boolean>(await supabase.rpc('is_admin'));
export const getStats = async (r: Range) => unwrap<Stats>(await supabase.rpc('admin_stats', { p_from: r.from, p_to: r.to }));

const COLS = 'id,code,name,phone,prize_id,prize_name,is_win,is_delivered,created_at';
export interface ParticipantQuery extends Range { search: string; prize: string }

function participantsQuery(q: ParticipantQuery, count = false) {
  let s = supabase.from('participants').select(COLS, count ? { count: 'exact' } : undefined)
    .order('created_at', { ascending: false }).order('id');
  if (q.from) s = s.gte('created_at', q.from);
  if (q.to) s = s.lte('created_at', q.to);
  if (q.prize) s = s.eq('prize_name', q.prize);
  // PostgREST filtrini buzadigan belgilar olib tashlanadi
  const term = q.search.replace(/[,()"\\%*]/g, ' ').trim();
  if (term) {
    const digits = term.replace(/\D/g, '');
    const parts = [`name.ilike.%${term}%`, `code.ilike.%${term}%`];
    if (digits.length >= 2) parts.push(`phone.like.%${digits}%`);
    s = s.or(parts.join(','));
  }
  return s;
}

export async function getParticipants(q: ParticipantQuery, page: number, size: number) {
  const { data, error, count } = await participantsQuery(q, true).range(page * size, page * size + size - 1);
  if (error) throw new Error(error.message);
  return { rows: (data ?? []) as Participant[], total: count ?? 0 };
}

/** Excel uchun hammasi: Supabase bir so'rovda 1000 tadan beradi. */
export async function getAllParticipants(q: ParticipantQuery): Promise<Participant[]> {
  const out: Participant[] = [];
  for (let from = 0; ; ) {
    const rows = unwrap(await participantsQuery(q).range(from, from + 999)) as Participant[];
    out.push(...rows);
    if (rows.length === 0) return out;
    from += rows.length;
    if (rows.length < 100) return out;
  }
}

async function run(p: PromiseLike<{ error: { message: string } | null }>) {
  const { error } = await p;
  if (error) throw new Error(error.message);
}

export const setDelivered = (id: string, v: boolean) => run(supabase.from('participants').update({ is_delivered: v }).eq('id', id));
export const deleteParticipant = (id: string) => run(supabase.from('participants').delete().eq('id', id));

export async function getPrizes(): Promise<(Prize & { won: number })[]> {
  const [prizes, counts] = await Promise.all([
    supabase.from('prizes').select('*').order('sort').order('created_at'),
    supabase.rpc('admin_prize_counts'),
  ]);
  const won = new Map(unwrap<{ prize_id: string; won: number }[]>(counts).map((c) => [c.prize_id, Number(c.won)]));
  return (unwrap(prizes) as Prize[]).map((p) => ({ ...p, won: won.get(p.id) ?? 0 }));
}
export type PrizeInput = Omit<Prize, 'id'>;
export const savePrize = (id: string | null, p: PrizeInput) =>
  run(id ? supabase.from('prizes').update(p).eq('id', id) : supabase.from('prizes').insert(p));
export const deletePrize = (id: string) => run(supabase.from('prizes').delete().eq('id', id));

export interface Settings { is_open: boolean; ends_at: string | null; unique_name: boolean; game: Game }
export const getSettings = async () => unwrap(await supabase.from('settings').select('is_open,ends_at,unique_name,game').single()) as Settings;
export const saveSettings = (s: Partial<Settings>) => run(supabase.from('settings').update(s).eq('id', true));
