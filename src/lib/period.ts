import type { Range } from './api';

export type Preset = 'today' | 'week' | 'month' | 'all' | 'custom';
export interface Period { preset: Preset; from: string; to: string }

// O'zbekistonda yozgi vaqt yo'q, doim +05:00
const TZ = '+05:00';
const tashkentDate = (d: Date) => new Date(d.getTime() + 5 * 3600_000).toISOString().slice(0, 10);
export const today = () => tashkentDate(new Date());
const daysAgo = (n: number) => tashkentDate(new Date(Date.now() - n * 86400_000));

export function toRange(p: Period): Range {
  const start = (d: string) => `${d}T00:00:00${TZ}`;
  switch (p.preset) {
    case 'today': return { from: start(today()), to: null };
    case 'week': return { from: start(daysAgo(6)), to: null };
    case 'month': return { from: start(daysAgo(29)), to: null };
    case 'custom': return { from: p.from ? start(p.from) : null, to: p.to ? `${p.to}T23:59:59.999${TZ}` : null };
    default: return { from: null, to: null };
  }
}

export function formatDateTime(iso: string): string {
  const s = new Date(new Date(iso).getTime() + 5 * 3600_000).toISOString();
  return `${s.slice(8, 10)}.${s.slice(5, 7)}.${s.slice(0, 4)} ${s.slice(11, 16)}`;
}
export const formatDate = (d: string) => `${d.slice(8, 10)}.${d.slice(5, 7)}.${d.slice(0, 4)}`;
