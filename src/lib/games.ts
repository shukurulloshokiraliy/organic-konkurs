import type { Kind, PublicPrize } from './api';
import { prizeName, splitName } from './prizeName';
import type { Dict, Lang } from './i18n';

export type Phase = 'idle' | 'play' | 'done';
/** Har bir o'yin shu shartnoma bilan ishlaydi: natija oldindan ma'lum, o'yin uni faqat ko'rsatadi. */
export interface GameProps {
  prizes: PublicPrize[];
  won: WonPrize | null;
  phase: Phase;
  disabled: boolean;
  choice: number;
  onStart: (choice?: number) => void;
  onFinish: () => void;
}
export type WonPrize = Pick<PublicPrize, 'kind' | 'is_win' | 'name_uz' | 'name_cyr' | 'name_ru'> & { prize_id: string | null };

type Named = Pick<PublicPrize, 'kind' | 'name_uz' | 'name_cyr' | 'name_ru'>;

/** O'yin ichidagi qisqa yozuv: "10%", "200 ming", "Fitochoy". */
export function shortLabel(p: Named, lang: Lang, t: Dict): string {
  const name = splitName(prizeName(p, lang))[0];
  if (p.kind === 'discount' || p.kind === 'radiator') return name.match(/\d+\s?%/)?.[0] ?? name;
  if (p.kind === 'voucher') return name.match(/\d+\s\p{L}+\.?/u)?.[0] ?? name;
  if (p.kind === 'consult' || p.kind === 'tea') return t.kinds[p.kind].short;
  return name;
}

export interface Segment { id: string | null; kind: Kind; is_win: boolean; prize: Named }

/** Baraban bo'laklari: chegirmalar orasiga boshqa sovg'alar bir tekis joylanadi. */
export function buildSegments(prizes: PublicPrize[], won: WonPrize | null): Segment[] {
  const pool = prizes.filter((p) => p.left !== 0 || p.id === won?.prize_id);
  const seg = (p: PublicPrize): Segment => ({ id: p.id, kind: p.kind, is_win: p.is_win, prize: p });
  const wins = pool.filter((p) => p.is_win).map(seg);
  const lose = pool.find((p) => !p.is_win);
  // Sovg'a ro'yxatdan chiqib ketgan bo'lsa ham, yutgan odam uni barabanda ko'radi
  if (won && !pool.some((p) => p.id === won.prize_id)) wins.push({ id: won.prize_id, kind: won.kind, is_win: won.is_win, prize: won });
  const plain = wins.filter((s) => s.kind === 'discount');
  const special = wins.filter((s) => s.kind !== 'discount');
  if (lose) for (let i = 0; i < Math.max(1, Math.round(wins.length / 4)); i++) special.splice((i * 3) % (special.length + 1), 0, seg(lose));
  const [a, b] = plain.length >= special.length ? [plain, special] : [special, plain];
  const out: Segment[] = [];
  let used = 0;
  a.forEach((s, i) => {
    out.push(s);
    while (used < Math.floor(((i + 1) * b.length) / a.length)) out.push(b[used++]);
  });
  if (!out.length) return out;
  const base = [...out];
  while (out.length < 8) out.push(...base);
  return out;
}

/** Bo'lak markazini tepadagi ko'rsatkichga olib keladigan burchak. `jitter` -0.5..0.5 */
export const stopAngle = (index: number, count: number, turns: number, jitter: number) =>
  360 * turns - index * (360 / count) + jitter * (360 / count) * 0.7;

/** Shu burchakda ko'rsatkich ostida turgan bo'lak. */
export const segmentAt = (angle: number, count: number) => {
  const step = 360 / count;
  return Math.round((((-angle % 360) + 360) % 360) / step) % count;
};

export interface PrizeGroup { kind: Kind; range: string; left: number; stock: number; items: { label: string; left: number }[] }

/** Sovg'alar ro'yxati turlar bo'yicha: "5–50% chegirma, 50 ta". */
export function groupPrizes(prizes: PublicPrize[], lang: Lang, t: Dict): PrizeGroup[] {
  const groups = new Map<string, PrizeGroup>();
  for (const p of prizes) {
    if (!p.is_win) continue;
    const label = shortLabel(p, lang, t);
    const key = p.kind === 'voucher' || p.kind === 'other' ? p.id : p.kind;
    const g = groups.get(key) ?? { kind: p.kind, range: '', left: 0, stock: 0, items: [] };
    g.items.push({ label, left: p.left ?? 0 });
    g.left += p.left ?? 0;
    g.stock += p.stock ?? 0;
    groups.set(key, g);
  }
  return [...groups.values()].map((g) => {
    const first = g.items[0].label, last = g.items[g.items.length - 1].label;
    return { ...g, range: g.items.length > 1 ? `${first.replace('%', '')}–${last}` : first };
  });
}
