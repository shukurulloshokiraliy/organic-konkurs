// Faqat ko'rsatish uchun: ma'lumot shu sahifa xotirasida turadi, hech qayerga yuborilmaydi.
import type { Contest, Kind, DrawError, DrawResult, Participant, ParticipantQuery, Prize, PrizeInput, Range, Settings, Stats } from '../src/lib/api';
import type { Lang } from '../src/lib/i18n';
export { prizeName } from '../src/lib/prizeName';

const id = () => Math.random().toString(36).slice(2, 10);
const code = () => Math.random().toString(16).slice(2, 8).toUpperCase().padEnd(6, 'A');
const P = (kind: Kind, name_uz: string, name_ru: string, stock: number | null, is_win = true): Prize =>
  ({ id: id(), kind, name_uz, name_ru, name_cyr: null, weight: stock ?? 135, stock, sort: ++n, is_win, is_active: is_win });
let n = 0;
const OG: [string, string] = [' (Organic Green mahsulotlariga)', ' (на продукцию Organic Green)'];
let prizes: Prize[] = [
  ...([[5, 14], [10, 12], [15, 8], [20, 6], [25, 4], [30, 3], [40, 2], [50, 1]] as const).map(([p, c]) => P('discount', `${p}% chegirma${OG[0]}`, `Скидка ${p}%${OG[1]}`, c)),
  ...([[200, 20], [500, 5]] as const).map(([p, c]) => P('voucher', `${p} ming so'mlik vaucher (Organic Green mahsulotlari uchun)`, `Ваучер на ${p} тыс. сум${OG[1]}`, c)),
  ...([[5, 5], [10, 3], [15, 2]] as const).map(([p, c]) => P('radiator', `Radiatorga ${p}% chegirma (A'lo Iqlim elektr radiatorlariga)`, `Скидка ${p}% на радиатор (электрические радиаторы A'lo Iqlim)`, c)),
  P('consult', 'Bepul konsultatsiya (Organic Green mutaxassisidan)', 'Бесплатная консультация (от специалиста Organic Green)', 20),
  P('tea', 'Bepul fitochoy (Organic Green giyohli choyi)', 'Бесплатный фиточай (травяной чай Organic Green)', 30),
  P('other', 'Keyingi safar', 'В другой раз', null, false),
];
let settings: Settings = { is_open: true, ends_at: null, unique_name: true, game: 'wheel' };
let mine: DrawResult | null = null;
export const pickGame = (game: Settings['game']) => { settings = { ...settings, game }; };
export const resetMine = () => { mine = null; };
export const getMyResult = async () => mine;
const NAMES = ['Dilnoza Namuna', 'Sardor Namuna', 'Gulnora Namuna', 'Jasur Namuna', 'Мадина Намуна', 'Bobur Namuna'];
const ago = () => new Date(Date.now() - Math.random() ** 2 * 40 * 86400_000).toISOString();
let people: Participant[] = Array.from({ length: 34 }, (_, i) => {
  const p = prizes[[0, 14, 8, 1, 13, 14, 2, 8, 10, 0, 14, 3, 13, 1, 14, 9, 4][i % 17]];
  return { id: id(), code: code(), name: NAMES[i % NAMES.length], phone: `99800${String(1000000 + i)}`, prize_id: p.id, prize_name: p.name_uz, is_win: true, is_delivered: i % 3 === 0, created_at: ago() };
});
const visits = Array.from({ length: 96 }, ago);
const won = (p: Prize) => people.filter((x) => x.prize_id === p.id).length;
const live = () => prizes.filter((p) => p.is_active && (p.stock === null || p.stock > won(p)));
const within = (iso: string, r: Range) => (!r.from || new Date(iso) >= new Date(r.from)) && (!r.to || new Date(iso) <= new Date(r.to));
const open = () => settings.is_open && (!settings.ends_at || new Date(settings.ends_at) > new Date());

export const getContest = async (): Promise<Contest> => ({ is_open: open(), ended: Boolean(settings.ends_at && new Date(settings.ends_at) <= new Date()), ends_at: settings.ends_at, game: settings.game, prizes: prizes.filter((p) => p.is_active).map((p) => ({ ...p, left: p.stock === null ? null : p.stock - won(p) })) });
export const trackVisit = async (_l: Lang) => { visits.push(new Date().toISOString()); };
export async function drawPrize(name: string, phone: string, _l: Lang): Promise<DrawResult | { error: DrawError }> {
  await new Promise((r) => setTimeout(r, 500));
  if (people.some((p) => p.phone === phone)) return { error: 'already' };
  if (settings.unique_name && people.some((p) => p.name.toLowerCase() === name.toLowerCase())) return { error: 'already_name' };
  if (!open()) return { error: 'closed' };
  const list = live();
  if (!list.length) return { error: 'no_prizes' };
  const w = (q: Prize) => q.weight * (q.stock ? (q.stock - won(q)) / q.stock : 1); // bazadagi hisob bilan bir xil
  let x = Math.random() * list.reduce((s, q) => s + w(q), 0);
  const p = list.find((q) => (x -= w(q)) < 0) ?? list[0];
  const row: Participant = { id: id(), code: code(), name, phone, prize_id: p.id, prize_name: p.name_uz, is_win: p.is_win, is_delivered: false, created_at: new Date().toISOString() };
  people.unshift(row);
  const res = { already: false, prize_id: p.id, kind: p.kind, is_win: p.is_win, code: row.code, name, phone, name_uz: p.name_uz, name_cyr: p.name_cyr, name_ru: p.name_ru };
  mine = { ...res, already: true };
  return res;
}
export const checkAdmin = async () => true;
export async function getStats(r: Range): Promise<Stats> {
  const v = visits.filter((x) => within(x, r)), p = people.filter((x) => within(x.created_at, r));
  const from = r.from ? new Date(r.from).getTime() : Math.min(...[...v, ...p.map((x) => x.created_at)].map((x) => +new Date(x)));
  const to = Math.min(Date.now(), r.to ? +new Date(r.to) : Date.now());
  const hour = to - from <= 25 * 3600_000, step = hour ? 3600_000 : 86400_000, T = 5 * 3600_000;
  const b = (t: number) => Math.floor((t + T) / step);
  const series = [];
  for (let i = b(from); i <= b(to); i++) series.push({ t: new Date(i * step).toISOString().slice(0, 16), visitors: v.filter((x) => b(+new Date(x)) === i).length, participants: p.filter((x) => b(+new Date(x.created_at)) === i).length });
  const by = new Map<string, number>();
  p.forEach((x) => by.set(x.prize_name, (by.get(x.prize_name) ?? 0) + 1));
  return { unit: hour ? 'hour' : 'day', visitors: v.length, visits: Math.round(v.length * 1.3), participants: p.length, series, prizes: [...by].map(([name, n]) => ({ name, n, is_win: name !== 'Keyingi safar' })).sort((a, c) => c.n - a.n) };
}
export async function getAllParticipants(q: ParticipantQuery) {
  const s = q.search.trim().toLowerCase(), d = s.replace(/\D/g, '');
  return people.filter((x) => within(x.created_at, q) && (!q.prize || x.prize_name === q.prize) && (!s || x.name.toLowerCase().includes(s) || x.code.toLowerCase().includes(s) || (d.length > 1 && x.phone.includes(d))))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}
export async function getParticipants(q: ParticipantQuery, page: number, size: number) { const all = await getAllParticipants(q); return { rows: all.slice(page * size, page * size + size), total: all.length }; }
export const setDelivered = async (i: string, v: boolean) => { people = people.map((p) => (p.id === i ? { ...p, is_delivered: v } : p)); };
export const deleteParticipant = async (i: string) => { people = people.filter((p) => p.id !== i); };
export const getPrizes = async () => [...prizes].sort((a, b) => a.sort - b.sort).map((p) => ({ ...p, won: won(p) }));
export const savePrize = async (i: string | null, p: PrizeInput) => { prizes = i ? prizes.map((x) => (x.id === i ? { ...x, ...p } : x)) : [...prizes, { ...p, id: id() }]; };
export const deletePrize = async (i: string) => { prizes = prizes.filter((p) => p.id !== i); };
export const getSettings = async () => settings;
export const saveSettings = async (s: Partial<Settings>) => { settings = { ...settings, ...s }; };
