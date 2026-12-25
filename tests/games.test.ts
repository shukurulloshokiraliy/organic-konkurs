import { describe, expect, it } from 'vitest';
import type { Kind, PublicPrize } from '../src/lib/api';
import { buildSegments, segmentAt, stopAngle } from '../src/lib/games';

const prize = (id: string, kind: Kind, extra: Partial<PublicPrize> = {}): PublicPrize =>
  ({ id, kind, name_uz: id, name_cyr: null, name_ru: null, is_win: true, stock: 5, left: 5, ...extra });
const pool = [...Array.from({ length: 8 }, (_, i) => prize(`d${i}`, 'discount')), prize('v1', 'voucher'), prize('v2', 'voucher'), prize('r', 'radiator'), prize('c', 'consult'), prize('t', 'tea')];

describe('baraban', () => {
  it("har bir sovg'a bir marta chiqadi", () => {
    expect(buildSegments(pool, null).map((s) => s.id).sort()).toEqual(pool.map((p) => p.id).sort());
  });
  it("ko'rsatkich doim yutilgan bo'lakda to'xtaydi", () => {
    for (const count of [8, 13, 15, 19]) for (let i = 0; i < count; i++) for (const j of [-0.5, -0.2, 0, 0.3, 0.5]) expect(segmentAt(stopAngle(i, count, 7, j), count)).toBe(i);
  });
  it("tugagan sovg'a yashiriladi, lekin yutilgan bo'lsa ko'rinadi", () => {
    const gone = [...pool.slice(1), prize('d0', 'discount', { left: 0 })];
    expect(buildSegments(gone, null).some((s) => s.id === 'd0')).toBe(false);
    const won = { prize_id: 'd0', kind: 'discount' as const, is_win: true, name_uz: 'd0', name_cyr: null, name_ru: null };
    expect(buildSegments(gone, won).some((s) => s.id === 'd0')).toBe(true);
    expect(buildSegments(pool, { ...won, prize_id: 'yangi' }).some((s) => s.id === 'yangi')).toBe(true);
  });
  it("bitta sovg'a qolsa ham baraban to'la", () => expect(buildSegments([pool[0]], null).length).toBeGreaterThanOrEqual(8));
});
